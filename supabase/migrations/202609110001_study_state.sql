-- Full validated state preserves the current engine and all catalog relationships.
-- Only the authenticated owner can read or write their row. No service key in the app.
create table public.study_state (
 user_id uuid primary key references auth.users(id) on delete cascade,
 payload jsonb not null check (jsonb_typeof(payload) = 'object' and coalesce(payload->>'version', '') = '2'),
 revision bigint not null default 1 check (revision > 0),
 mutation_id uuid not null,
 updated_at timestamptz not null default now(),
 constraint payload_size check (octet_length(payload::text) <= 8000000)
);
alter table public.study_state enable row level security;
create policy owner_read on public.study_state for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.study_state from anon, authenticated;
grant select on public.study_state to authenticated;

create function public.save_study_state(p_payload jsonb, p_expected_revision bigint, p_mutation_id uuid)
returns table(revision bigint, mutation_id uuid)
language plpgsql security definer set search_path = '' as $$
declare current_row public.study_state; owner_id uuid := auth.uid();
begin
 if owner_id is null then raise exception 'Authentication required' using errcode='28000'; end if;
 if p_expected_revision is null or p_expected_revision < 0 or p_mutation_id is null then
  raise exception 'Invalid revision or mutation' using errcode='22023';
 end if;
 -- Serialize creation and updates per owner, including concurrent first imports.
 perform pg_advisory_xact_lock(hashtextextended(owner_id::text, 0));
 select * into current_row from public.study_state where user_id=owner_id for update;
 if found then
  if current_row.mutation_id=p_mutation_id then
   if current_row.payload<>p_payload then raise exception 'Mutation reused' using errcode='22023'; end if;
   return query select current_row.revision,current_row.mutation_id; return;
  end if;
  if current_row.revision<>p_expected_revision then raise exception 'SYNC_CONFLICT' using errcode='40001'; end if;
  update public.study_state set payload=p_payload, revision=study_state.revision+1,
   mutation_id=p_mutation_id, updated_at=now() where user_id=owner_id;
 else
  if p_expected_revision<>0 then raise exception 'SYNC_CONFLICT' using errcode='40001'; end if;
  insert into public.study_state(user_id,payload,mutation_id) values(owner_id,p_payload,p_mutation_id);
 end if;
 return query select s.revision,s.mutation_id from public.study_state s where s.user_id=owner_id;
end;
$$;
revoke all on function public.save_study_state(jsonb,bigint,uuid) from public, anon;
grant execute on function public.save_study_state(jsonb,bigint,uuid) to authenticated;
