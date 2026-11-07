-- Additive, server-only metadata for the read-only Security Center.
-- No study rows, memberships, invitations or existing administrative actions change.
create schema if not exists private;
create table private.admin_security_credentials (
 user_id uuid primary key references auth.users(id) on delete cascade,
 password_hash text check(password_hash is null or password_hash ~ '^[a-f0-9]{64}$'),
 salt text check(salt is null or salt ~ '^[a-f0-9]{64}$'),
 attempts integer not null default 0,
 window_started timestamptz not null default now(),
 session_hash text,
 session_binding text,
 session_expires_at timestamptz,
 updated_at timestamptz not null default now()
);
alter table private.admin_security_credentials enable row level security;
revoke all on private.admin_security_credentials from public,anon,authenticated,service_role;
grant usage on schema private to service_role;
grant select,insert,update on private.admin_security_credentials to service_role;
create function public.admin_security_store(p_user uuid,p_action text,p_data jsonb default '{}') returns jsonb
language plpgsql security invoker set search_path='' as $$
declare c private.admin_security_credentials; expiry timestamptz;
begin
 if not exists(select 1 from public.app_members where user_id=p_user and role='admin' and active and (invitation_expires_at is null or invitation_expires_at>now())) then raise exception 'Administrator required' using errcode='42501';end if;
 if p_action='status' then
  return jsonb_build_object('configured',exists(select 1 from private.admin_security_credentials where user_id=p_user and password_hash is not null));
 end if;
 insert into private.admin_security_credentials(user_id) values(p_user) on conflict(user_id) do nothing;
 select * into c from private.admin_security_credentials where user_id=p_user for update;
 if p_action='attempt' then
  if c.window_started<=now()-interval '15 minutes' then
   update private.admin_security_credentials set attempts=0,window_started=now() where user_id=p_user returning * into c;
  end if;
  if c.attempts>=5 then return jsonb_build_object('allowed',false);end if;
  update private.admin_security_credentials set attempts=attempts+1 where user_id=p_user;
  return jsonb_build_object('allowed',true,'password_hash',c.password_hash,'salt',c.salt);
 elsif p_action='configure' then
  if c.password_hash is not null then raise exception 'Already configured';end if;
  if coalesce(p_data->>'passwordHash','') !~ '^[a-f0-9]{64}$' or coalesce(p_data->>'salt','') !~ '^[a-f0-9]{64}$' then raise exception 'Invalid credential';end if;
  update private.admin_security_credentials set password_hash=p_data->>'passwordHash',salt=p_data->>'salt',updated_at=now() where user_id=p_user;
 elsif p_action='unlock' then
  if c.password_hash is null or coalesce(p_data->>'sessionHash','') !~ '^[a-f0-9]{64}$' or coalesce(p_data->>'binding','') !~ '^[a-f0-9]{64}$' then raise exception 'Invalid session';end if;
  expiry=now()+interval '10 minutes';
  update private.admin_security_credentials set attempts=0,window_started=now(),session_hash=p_data->>'sessionHash',session_binding=p_data->>'binding',session_expires_at=expiry where user_id=p_user;
  return jsonb_build_object('expires_at',expiry);
 elsif p_action='check' then
  return jsonb_build_object('allowed',c.session_expires_at>now() and c.session_hash=p_data->>'sessionHash' and c.session_binding=p_data->>'binding','expires_at',c.session_expires_at);
 elsif p_action='lock' then
  update private.admin_security_credentials set session_hash=null,session_binding=null,session_expires_at=null where user_id=p_user;
 else raise exception 'Unknown operation';end if;
 return '{}'::jsonb;
end;
$$;
revoke all on function public.admin_security_store(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.admin_security_store(uuid,text,jsonb) to service_role;
