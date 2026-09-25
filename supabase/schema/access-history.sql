-- Append-only administrative history and first successful account load.
-- Study payloads and existing memberships are left intact.
alter table public.app_members add column if not exists first_access_at timestamptz;

create table if not exists public.access_events (
 id uuid primary key default gen_random_uuid(),
 actor_id uuid references auth.users(id) on delete set null,
 subject_user_id uuid references auth.users(id) on delete set null,
 subject_email text not null default '' check (char_length(subject_email) <= 254),
 request_id uuid,
 invitation_id uuid,
 action text not null check (char_length(action) between 1 and 80),
 outcome text not null check (outcome in ('completed','email_requested','link_generated','failed')),
 detail text not null default '' check (char_length(detail) <= 120),
 created_at timestamptz not null default now()
);
create index if not exists access_events_recent on public.access_events (created_at desc, id desc);
create index if not exists access_events_subject on public.access_events (subject_email, created_at desc);
alter table public.access_events enable row level security;
revoke all on public.access_events from public, anon, authenticated;
grant select, insert on public.access_events to service_role;
