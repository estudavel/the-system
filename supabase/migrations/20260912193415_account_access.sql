create table public.app_members(
 user_id uuid primary key references auth.users(id) on delete cascade,
 email text not null unique, role text not null default 'member' check(role in ('admin','member')),
 active boolean not null default true, created_at timestamptz not null default now()
);
alter table public.app_members enable row level security;
revoke all on public.app_members from anon, authenticated;
grant select on public.app_members to authenticated;
create policy own_membership on public.app_members for select to authenticated using((select auth.uid())=user_id);
insert into public.app_members(user_id,email,role) select id,lower(email),'admin' from auth.users where lower(email)='estudavel@gmail.com';
drop policy owner_read on public.study_state;
create policy owner_read on public.study_state for select to authenticated using((select auth.uid())=user_id and exists(select 1 from public.app_members m where m.user_id=(select auth.uid()) and m.active));
create or replace function public.save_study_state(p_payload jsonb, p_expected_revision bigint, p_mutation_id uuid)
returns table(revision bigint, mutation_id uuid)
language plpgsql security definer set search_path = '' as $$
declare current_row public.study_state; owner_id uuid := auth.uid();
begin
 if not exists(select 1 from public.app_members m where m.user_id=owner_id and m.active) then raise exception 'Account access inactive' using errcode='28000'; end if;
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
