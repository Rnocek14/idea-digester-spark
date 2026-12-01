-- Disposable Postgres database only. Do not run against production.
\set ON_ERROR_STOP on
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create table public.city_config(
 id text primary key, city_name text not null, site_name text not null,
 site_domain text, timezone text, status text
);
create table public.content_queue(
 id uuid primary key default gen_random_uuid(), city_id text references public.city_config(id),
 source_id uuid, title text, event_date date, original_url text, normalized_url text,
 safety_level text, status text, geo_tier smallint, is_sponsored boolean, is_breaking boolean,
 publish_date timestamptz, metadata jsonb, reviewed_at timestamptz, reviewed_by uuid
);
grant select on public.city_config,public.content_queue to service_role;
insert into public.city_config values
 ('default','Lake Geneva','Lake Geneva Brief','lakegenevabrief.com','America/Chicago','active'),
 ('east','Eastville','Eastville Brief','east.example.test','America/New_York','active'),
 ('west','Westville','Westville Brief','west.example.test','America/Los_Angeles','active'),
 ('bad-zone','Bad zone','Bad zone Brief','zone.example.test','Invalid/Zone','active'),
 ('wrong-host','Wrong host','Wrong Host Brief','different.example.test','America/Chicago','active'),
 ('paused','Paused','Paused Brief','paused.example.test','America/Chicago','paused'),
 ('disabled','Disabled','Disabled Brief','disabled.example.test','America/Chicago','active');
