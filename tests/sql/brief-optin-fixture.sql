-- Disposable schema for the legacy subscriber interface; not production DDL.
\set ON_ERROR_STOP on
create table public.subscribers(
 id uuid primary key default gen_random_uuid(),
 email text not null unique,
 city_id uuid,
 status text not null default 'active',
 source text,
 referred_by_code text,
 subscribed_at timestamptz not null default now()
);
alter table public.subscribers enable row level security;
grant select,insert,update,delete on public.subscribers to service_role;
insert into public.subscribers(email,status) values('legacy@example.test','active'),('Unsubscribed@example.test','unsubscribed');
