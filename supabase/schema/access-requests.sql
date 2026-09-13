create table public.access_requests (
 id uuid primary key default gen_random_uuid(),
 name text not null check(char_length(name) between 1 and 80),
 email text not null unique check(char_length(email)<=254 and email=lower(trim(email))),
 status text not null default 'pending' check(status in ('pending','processing','approved','declined')),
 created_at timestamptz not null default now(),
 reviewed_at timestamptz,
 reviewed_by uuid references auth.users(id),
 invitation_method text check(invitation_method in ('email','link'))
);
alter table public.access_requests enable row level security;
revoke all on public.access_requests from anon, authenticated;
grant all on public.access_requests to service_role;
create index access_requests_created on public.access_requests(created_at);
create function public.submit_access_request(p_name text,p_email text) returns void
language plpgsql security invoker set search_path='' as $$
begin
 if p_name is null or char_length(trim(p_name)) not between 1 and 80 or p_email is null or char_length(p_email)>254 or p_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then raise exception 'Invalid request'; end if;
 perform pg_advisory_xact_lock(hashtextextended('access_requests_limit',0));
 if exists(select 1 from public.access_requests where email=lower(trim(p_email))) then return; end if;
 if (select count(*) from public.access_requests where created_at>now()-interval '1 hour')>=100 then raise exception 'Request limit reached'; end if;
 insert into public.access_requests(name,email) values(trim(p_name),lower(trim(p_email))) on conflict(email) do nothing;
end;
$$;
revoke all on function public.submit_access_request(text,text) from public,anon,authenticated;
grant execute on function public.submit_access_request(text,text) to service_role;
