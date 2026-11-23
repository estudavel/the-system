-- Compatible with the currently deployed backend; independent of staged auth changes.
create table private.abuse_budgets (
 scope text not null,
 fingerprint text not null check(fingerprint ~ '^[a-f0-9]{64}$'),
 window_started timestamptz not null default now(),
 attempts integer not null default 0 check(attempts>=0),
 primary key(scope,fingerprint)
);
create index abuse_budgets_expiry on private.abuse_budgets(window_started);
alter table private.abuse_budgets enable row level security;
revoke all on private.abuse_budgets from public,anon,authenticated;
grant usage on schema private to service_role;
grant select,insert,update,delete on private.abuse_budgets to service_role;

create function private.consume_abuse_budget(p_scope text,p_key text) returns integer
language plpgsql security invoker set search_path='' as $$
declare budget integer; duration integer; c private.abuse_budgets;
begin
 case p_scope
 when 'account-ip' then budget=180;duration=60;
 when 'security-ip' then budget=120;duration=60;
 when 'account-user' then budget=120;duration=60;
 when 'security-user' then budget=60;duration=60;
 when 'access-ip' then budget=5;duration=600;
 when 'access-email' then budget=3;duration=3600;
 when 'access-global' then budget=120;duration=3600;
 when 'study-minute' then budget=120;duration=60;
 when 'study-hour' then budget=3600;duration=3600;
 else raise exception 'Invalid budget scope';
 end case;
 if p_key is null or p_key!~'^[a-f0-9]{64}$' then raise exception 'Invalid budget key';end if;
 -- Bounded expiry cleanup; no raw addresses, emails, tokens or study documents.
 delete from private.abuse_budgets where (scope,fingerprint) in
 (select scope,fingerprint from private.abuse_budgets where window_started<now()-interval '24 hours' limit 32 for update skip locked);
 insert into private.abuse_budgets(scope,fingerprint) values(p_scope,p_key) on conflict do nothing;
 select * into strict c from private.abuse_budgets where scope=p_scope and fingerprint=p_key for update;
 if c.window_started<=now()-make_interval(secs=>duration) then
 update private.abuse_budgets set attempts=0,window_started=now() where scope=p_scope and fingerprint=p_key returning * into c;
 end if;
 if c.attempts>=budget then return greatest(1,ceil(extract(epoch from c.window_started+make_interval(secs=>duration)-now()))::integer);end if;
 update private.abuse_budgets set attempts=attempts+1 where scope=p_scope and fingerprint=p_key;
 return 0;
end;
$$;
revoke all on function private.consume_abuse_budget(text,text) from public,anon,authenticated;
grant execute on function private.consume_abuse_budget(text,text) to service_role;
create function public.reserve_abuse_budget(p_scope text,p_key text) returns integer
language sql security invoker set search_path='' as $$ select private.consume_abuse_budget(p_scope,p_key) $$;
revoke all on function public.reserve_abuse_budget(text,text) from public,anon,authenticated;
grant execute on function public.reserve_abuse_budget(text,text) to service_role;

create function private.throttle_study_write() returns trigger
language plpgsql security definer set search_path='' as $$
declare owner_id uuid:=auth.uid(); wait_seconds integer; fingerprint text;
begin
 -- Service-side maintenance is unaffected. Client writes remain subject to the existing owner RPC/RLS.
 if owner_id is null then return new;end if;
 if new.user_id<>owner_id then raise exception 'Owner required' using errcode='42501';end if;
 fingerprint=encode(sha256(convert_to(owner_id::text,'UTF8')),'hex');
 wait_seconds=private.consume_abuse_budget('study-minute',fingerprint);
 if wait_seconds=0 then wait_seconds=private.consume_abuse_budget('study-hour',fingerprint);end if;
 if wait_seconds>0 then raise exception using message='STUDY_RATE_LIMIT',detail=wait_seconds::text,errcode='P0001';end if;
 return new;
end;
$$;
revoke all on function private.throttle_study_write() from public,anon,authenticated,service_role;
create trigger throttle_study_write before insert or update on public.study_state for each row execute function private.throttle_study_write();
