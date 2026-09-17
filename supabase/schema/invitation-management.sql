-- Additive invitation tracking. No study payloads or existing memberships are deleted.
alter table public.access_requests add column admin_note text not null default '' check(char_length(admin_note)<=2000);
alter table public.access_requests add column archived_at timestamptz;
alter table public.app_members add column invitation_expires_at timestamptz;
create table public.account_invitations (
 id uuid primary key default gen_random_uuid(),
 user_id uuid unique references auth.users(id) on delete set null,
 request_id uuid references public.access_requests(id),
 email text not null unique check(email=lower(trim(email)) and char_length(email)<=254),
 name text not null default '' check(char_length(name)<=80),
 admin_note text not null default '' check(char_length(admin_note)<=2000),
 status text not null check(status in ('processing','pending','accepted','revoked','failed')),
 method text not null default 'link' check(method in ('email','link')),
 created_at timestamptz not null default now(),
 expires_at timestamptz, accepted_at timestamptz, revoked_at timestamptz, archived_at timestamptz,
 last_sent_at timestamptz, last_attempt_at timestamptz,
 lock_id uuid, locked_until timestamptz,
 version integer not null default 1,
 last_error text,
 created_by uuid references auth.users(id)
);
alter table public.account_invitations enable row level security;
revoke all on public.account_invitations from public,anon,authenticated;
grant all on public.account_invitations to service_role;
create index account_invitations_created on public.account_invitations(created_at desc);
create index account_invitations_request on public.account_invitations(request_id);
create index account_invitations_actor on public.account_invitations(created_by);
-- Preserve legacy access; unknown invitation expiry/completion dates remain unknown.
insert into public.account_invitations(user_id,email,name,status,created_at,request_id,method)
 select m.user_id,lower(trim(m.email)),left(coalesce(r.name,u.raw_user_meta_data->>'name',''),80),
 case when u.raw_app_meta_data->>'needs_password'='true' then case when m.active then 'pending' else 'revoked' end else 'accepted' end,
 m.created_at,r.id,coalesce(r.invitation_method,'link')
 from public.app_members m join auth.users u on u.id=m.user_id left join public.access_requests r on r.email=lower(m.email)
 where m.role='member';

-- Narrow privileged lookup: returns only whether a password exists; never exposes hashes.
create schema if not exists private;
grant usage on schema private to service_role;
create function private.account_password_ready(p_user uuid) returns boolean
language sql security definer set search_path='' as $$
 select exists(select 1 from auth.users u join public.app_members m on m.user_id=u.id where u.id=p_user and m.active and coalesce(u.encrypted_password,'')<>'');
$$;
revoke all on function private.account_password_ready(uuid) from public,anon,authenticated;
grant execute on function private.account_password_ready(uuid) to service_role;

create function public.manage_invitation(p_actor uuid,p_action text,p_data jsonb) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare i public.account_invitations; r public.access_requests; expiry timestamptz; email_value text; lock_value uuid; hours_value integer; uid_value uuid;
begin
 if p_action='accept' then
  if not private.account_password_ready(p_actor) then raise exception 'Defina sua senha antes de concluir.'; end if;
  select * into i from public.account_invitations where user_id=p_actor for update;
  if not exists(select 1 from public.app_members where user_id=p_actor and active and (invitation_expires_at is null or invitation_expires_at>now())) then raise exception 'Acesso inativo ou convite expirado.'; end if;
  if i.id is not null then
   if i.status='accepted' then return to_jsonb(i); end if;
   if i.status<>'pending' or (i.expires_at is not null and i.expires_at<=now()) then raise exception 'Convite indisponível. Peça um novo convite.'; end if;
   update public.account_invitations set status='accepted',accepted_at=now(),lock_id=null,locked_until=null,version=version+1 where id=i.id returning * into i;
  end if;
  update public.app_members set invitation_expires_at=null where user_id=p_actor;
  return coalesce(to_jsonb(i),'{}'::jsonb);
 end if;
 if not exists(select 1 from public.app_members where user_id=p_actor and role='admin' and active) then raise exception 'Somente administradores.'; end if;
 if p_action='create' then
  email_value=lower(trim(p_data->>'email'));
  if email_value is null or email_value !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then raise exception 'E-mail inválido.'; end if;
  perform pg_advisory_xact_lock(hashtextextended(email_value,4));
  if exists(select 1 from public.app_members where lower(email)=email_value) or exists(select 1 from public.account_invitations where email=email_value) then raise exception 'Este e-mail já tem conta ou convite. Localize-o no painel.'; end if;
  if p_data->>'requestId' is not null then
   select * into r from public.access_requests where id=(p_data->>'requestId')::uuid for update;
   if r.id is null or r.status<>'pending' or r.archived_at is not null or r.email<>email_value then raise exception 'O pedido já foi analisado. Atualize a lista.'; end if;
  elsif exists(select 1 from public.access_requests where email=email_value and status in ('pending','processing')) then raise exception 'Este e-mail já solicitou acesso. Aprove o pedido em Solicitações.';
  end if;
  insert into public.account_invitations(email,name,admin_note,status,created_by,request_id)
   values(email_value,coalesce(p_data->>'name',''),coalesce(p_data->>'note',''),'failed',p_actor,r.id) returning * into i;
  return to_jsonb(i);
 end if;
 select * into i from public.account_invitations where id=(p_data->>'id')::uuid for update;
 if i.id is null then raise exception 'Convite não encontrado.'; end if;
 if p_action in ('bind','finish','fail') then
  if i.lock_id is distinct from (p_data->>'lockId')::uuid or i.status<>'processing' then raise exception 'A operação mudou. Atualize a lista.'; end if;
 elsif i.locked_until>now() then raise exception 'Convite em processamento. Aguarde e atualize.';
 elsif p_data->>'version' is not null and i.version<>(p_data->>'version')::integer then raise exception 'Outra alteração foi salva. Atualize a lista.';
 end if;
 if p_action='reserve' then
  if i.status='accepted' then raise exception 'Cadastro já concluído. Use a lista de usuários.'; end if;
  if i.last_attempt_at>now()-interval '60 seconds' then raise exception 'Aguarde 60 segundos antes de reenviar.'; end if;
  hours_value=(p_data->>'hours')::integer;
  if hours_value is null or hours_value not between 1 and 24 then raise exception 'Escolha de 1 a 24 horas de validade.'; end if;
  lock_value=gen_random_uuid();
  update public.account_invitations set status='processing',lock_id=lock_value,locked_until=now()+interval '5 minutes',last_attempt_at=now(),expires_at=now()+hours_value*interval '1 hour',archived_at=null,last_error=null,version=version+1 where id=i.id returning * into i;
  -- A failed renewal never silently re-enables an old link.
  update public.app_members set active=false where user_id=i.user_id and role='member';
 elsif p_action='bind' then
  uid_value=(p_data->>'userId')::uuid;
  if i.user_id is not null and i.user_id<>uid_value then raise exception 'Conta incompatível com o convite.'; end if;
  if exists(select 1 from public.app_members where user_id=uid_value and (role<>'member' or lower(email)<>i.email)) then raise exception 'Conta incompatível.'; end if;
  update public.account_invitations set user_id=uid_value where id=i.id returning * into i;
 elsif p_action='finish' then
  if i.user_id is null then raise exception 'Conta não vinculada.'; end if;
  insert into public.app_members(user_id,email,role,active,invitation_expires_at) values(i.user_id,i.email,'member',true,i.expires_at)
   on conflict(user_id) do update set active=true,invitation_expires_at=excluded.invitation_expires_at where app_members.role='member';
  update public.account_invitations set status='pending',method=p_data->>'method',last_sent_at=now(),revoked_at=null,lock_id=null,locked_until=null,last_error=null where id=i.id returning * into i;
  update public.access_requests set status='approved',reviewed_at=now(),reviewed_by=p_actor,invitation_method=i.method where id=i.request_id;
 elsif p_action='fail' then
  update public.account_invitations set status='failed',last_error=left(p_data->>'error',300),lock_id=null,locked_until=null where id=i.id returning * into i;
 elsif p_action='edit' then
  if i.status='accepted' then raise exception 'Cadastro concluído; convite não pode ser editado.'; end if;
  expiry=coalesce((p_data->>'expiresAt')::timestamptz,i.expires_at);
  if expiry is distinct from i.expires_at then
   if i.status<>'pending' or i.expires_at<=now() or expiry<=now() or expiry>now()+interval '24 hours' then raise exception 'Para convite vencido ou revogado, use Renovar. A validade deve ser de até 24 horas.'; end if;
  end if;
  update public.account_invitations set name=coalesce(p_data->>'name',name),admin_note=coalesce(p_data->>'note',admin_note),expires_at=expiry,version=version+1 where id=i.id returning * into i;
  update public.app_members set invitation_expires_at=i.expires_at where user_id=i.user_id and role='member';
 elsif p_action='revoke' then
  if i.status='accepted' then raise exception 'Cadastro concluído. Use Suspender na lista de usuários.'; end if;
  update public.account_invitations set status='revoked',revoked_at=now(),version=version+1 where id=i.id returning * into i;
  update public.app_members set active=false where user_id=i.user_id and role='member';
 elsif p_action='archive' then
  if i.status in ('pending','processing') then raise exception 'Revogue o convite antes de arquivar.'; end if;
  update public.account_invitations set archived_at=now(),version=version+1 where id=i.id returning * into i;
 else raise exception 'Ação inválida.';
 end if;
 return to_jsonb(i);
end;
$$;
revoke all on function public.manage_invitation(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.manage_invitation(uuid,text,jsonb) to service_role;

-- Enforce configured invitation expiry on the data boundary, not just in the UI.
drop policy owner_read on public.study_state;
create policy owner_read on public.study_state for select to authenticated using((select auth.uid())=user_id and exists(select 1 from public.app_members m where m.user_id=(select auth.uid()) and m.active and (m.invitation_expires_at is null or m.invitation_expires_at>now())));

create or replace function public.save_study_state(p_payload jsonb, p_expected_revision bigint, p_mutation_id uuid)
returns table(revision bigint, mutation_id uuid)
language plpgsql security definer set search_path = '' as $$
declare current_row public.study_state; owner_id uuid := auth.uid();
begin
 if not exists(select 1 from public.app_members m where m.user_id=owner_id and m.active and (m.invitation_expires_at is null or m.invitation_expires_at>now())) then raise exception 'Account access inactive' using errcode='28000'; end if;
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
create or replace function public.submit_access_request(p_name text,p_email text) returns void
language plpgsql security invoker set search_path='' as $$
begin
 if p_name is null or char_length(trim(p_name)) not between 1 and 80 or p_email is null or char_length(p_email)>254 or p_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then raise exception 'Invalid request'; end if;
 perform pg_advisory_xact_lock(hashtextextended('access_requests_limit',0));
 if exists(select 1 from public.access_requests where email=lower(trim(p_email))) or exists(select 1 from public.app_members where lower(email)=lower(trim(p_email))) or exists(select 1 from public.account_invitations where email=lower(trim(p_email))) then return; end if;
 if (select count(*) from public.access_requests where created_at>now()-interval '1 hour')>=100 then raise exception 'Request limit reached'; end if;
 insert into public.access_requests(name,email) values(trim(p_name),lower(trim(p_email))) on conflict(email) do nothing;
end;
$$;
revoke all on function public.submit_access_request(text,text) from public,anon,authenticated;
grant execute on function public.submit_access_request(text,text) to service_role;
