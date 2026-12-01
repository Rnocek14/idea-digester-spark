-- Requires brief-growth-engine-prepare.sql and the Supabase Vault extension.
-- Disabled by default. No token, real account, schedule or outbound call here.
begin;
create table if not exists public.brief_facebook_policy(
 id boolean primary key default true check(id),
 enabled boolean not null default false
);
insert into public.brief_facebook_policy(id) values(true) on conflict do nothing;
create table if not exists public.brief_facebook_channels(
 city_id text primary key references public.brief_growth_markets(city_id) on delete restrict,
 page_id text not null unique check(page_id ~ '^[0-9]{1,32}$'),
 vault_secret_id uuid not null,
 mode text not null default 'off' check(mode in ('off','auto_calendar')),
 verified_at timestamptz,
 enabled_at timestamptz,
 paused_at timestamptz,
 last_error text,
 check(mode='off' or (verified_at is not null and enabled_at is not null))
);
create table if not exists public.brief_facebook_attempts(
 id uuid primary key default gen_random_uuid(),
 campaign_id uuid not null unique references public.brief_growth_campaigns(id) on delete restrict,
 city_id text not null references public.brief_facebook_channels(city_id) on delete restrict,
 page_id text not null,
 vault_secret_id uuid not null,
 claim_token uuid not null unique default gen_random_uuid(),
 started_at timestamptz not null,
 finished_at timestamptz,
 status text not null check(status in ('sending','accepted','blocked','failed','uncertain')),
 result_code text,
 provider_id text unique,
 check(status<>'accepted' or provider_id is not null)
);
create index if not exists brief_facebook_stuck_idx on public.brief_facebook_attempts(started_at) where status='sending';
alter table public.brief_growth_campaigns drop constraint if exists brief_growth_campaigns_status_check;
alter table public.brief_growth_campaigns add constraint brief_growth_campaigns_status_check check(status in ('review_required','expired','rejected','delivery_pending','delivered','delivery_exception'));
alter table public.brief_facebook_policy enable row level security;
alter table public.brief_facebook_channels enable row level security;
alter table public.brief_facebook_attempts enable row level security;
revoke all on public.brief_facebook_policy,public.brief_facebook_channels,public.brief_facebook_attempts from public,anon,authenticated;
grant select,insert,update on public.brief_facebook_policy,public.brief_facebook_channels,public.brief_facebook_attempts to service_role;

create or replace function public.brief_facebook_verify_worker(candidate_sha256 text)
returns boolean language sql stable security invoker set search_path='' as $$
 select coalesce(candidate_sha256 ~ '^[a-f0-9]{64}$' and exists(
  select 1 from vault.decrypted_secrets where name='brief_facebook_worker_v1'
  and encode(extensions.digest(convert_to(decrypted_secret,'UTF8'),'sha256'),'hex')=candidate_sha256
 ),false)
$$;

create or replace function public.brief_facebook_claim(p_now timestamptz default now())
returns jsonb language plpgsql security invoker set search_path='' as $$
declare c record; a record; stale record;
begin
 -- A lost worker cannot safely determine whether Meta created the post.
 -- Hold the campaign and pause the account. Never recycle the claim.
 for stale in select id,city_id,campaign_id from public.brief_facebook_attempts
   where status='sending' and started_at<p_now-interval '15 minutes'
   order by started_at limit 100 for update skip locked
 loop
  update public.brief_facebook_attempts set status='uncertain',finished_at=p_now,result_code='worker_claim_expired' where id=stale.id;
  update public.brief_growth_campaigns set status='delivery_exception' where id=stale.campaign_id;
  update public.brief_facebook_channels set paused_at=p_now,last_error='worker_claim_expired' where city_id=stale.city_id;
 end loop;
 if not exists(select 1 from public.brief_facebook_policy where id and enabled) then return null; end if;
 select d.id campaign_id,d.city_id,ch.page_id,ch.vault_secret_id
 into c
 from public.brief_growth_campaigns d
 join public.brief_growth_markets m on m.city_id=d.city_id
 join public.brief_facebook_channels ch on ch.city_id=d.city_id
 join public.city_config cfg on cfg.id=d.city_id
 where d.kind='weekly_discovery' and d.status='review_required' and d.source_story_id is null
  and d.expires_at>p_now and d.created_at<=p_now and d.created_at>=ch.enabled_at
  and ch.mode='auto_calendar' and ch.paused_at is null and ch.verified_at<=p_now and ch.enabled_at<=p_now
  and m.enabled and cfg.status='active' and cfg.site_domain=m.approved_host
  and cfg.timezone in (select name from pg_catalog.pg_timezone_names)
  and case when cfg.timezone in (select name from pg_catalog.pg_timezone_names) then (p_now at time zone cfg.timezone)::time>=time '09:00' and (p_now at time zone cfg.timezone)::time<time '18:00' else false end
  and not exists(select 1 from public.brief_facebook_attempts x where x.campaign_id=d.id or (x.city_id=d.city_id and (x.status='sending' or x.started_at>=p_now-interval '24 hours')))
 order by d.created_at,d.id limit 1 for update of ch,d skip locked;
 if not found then return null; end if;
 insert into public.brief_facebook_attempts(campaign_id,city_id,page_id,vault_secret_id,started_at,status)
 values(c.campaign_id,c.city_id,c.page_id,c.vault_secret_id,p_now,'sending') returning id,claim_token into a;
 update public.brief_growth_campaigns set status='delivery_pending' where id=c.campaign_id;
 return jsonb_build_object('attempt_id',a.id,'claim_token',a.claim_token);
end $$;

-- This private payload lookup happens immediately before the provider call.
-- Credentials never appear in dashboard reads, logs or worker responses.
create or replace function public.brief_facebook_payload(p_attempt_id uuid,p_claim_token uuid)
returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('pageId',a.page_id,'pageToken',s.decrypted_secret,'approvedHost',m.approved_host,'message',d.copy_text,'link',d.target_url)
 from public.brief_facebook_attempts a
 join public.brief_facebook_channels ch on ch.city_id=a.city_id and ch.page_id=a.page_id and ch.vault_secret_id=a.vault_secret_id
 join public.brief_growth_campaigns d on d.id=a.campaign_id and d.city_id=a.city_id
 join public.brief_growth_markets m on m.city_id=a.city_id
 join public.city_config cfg on cfg.id=a.city_id
 join vault.decrypted_secrets s on s.id=a.vault_secret_id
 where a.id=p_attempt_id and a.claim_token=p_claim_token and a.status='sending'
 and a.started_at between now()-interval '15 minutes' and now()
 and d.kind='weekly_discovery' and d.source_story_id is null and d.status='delivery_pending' and d.expires_at>now()
 and d.created_at between ch.enabled_at and now() and ch.mode='auto_calendar' and ch.paused_at is null and ch.verified_at<=now()
 and case when cfg.timezone in (select name from pg_catalog.pg_timezone_names) then (now() at time zone cfg.timezone)::time>=time '09:00' and (now() at time zone cfg.timezone)::time<time '18:00' else false end
 and m.enabled and cfg.status='active' and cfg.site_domain=m.approved_host
 and exists(select 1 from public.brief_facebook_policy where id and enabled)
$$;

create or replace function public.brief_facebook_finish(p_attempt_id uuid,p_claim_token uuid,p_status text,p_code text,p_provider_id text default null)
returns boolean language plpgsql security invoker set search_path='' as $$
declare a record;
begin
 if p_status not in ('accepted','blocked','failed','uncertain') or p_status is null or p_code is null or p_code !~ '^[a-z0-9_]{1,100}$' or
  (p_status='accepted' and (p_provider_id is null or p_provider_id !~ '^[0-9]+(_[0-9]+)?$')) or
  (p_status<>'accepted' and p_provider_id is not null) then raise exception 'Invalid delivery result'; end if;
 update public.brief_facebook_attempts set status=p_status,finished_at=now(),result_code=p_code,provider_id=p_provider_id
 where id=p_attempt_id and claim_token=p_claim_token and status='sending' returning city_id,campaign_id into a;
 if not found then return false; end if;
 update public.brief_growth_campaigns set status=case when p_status='accepted' then 'delivered' else 'delivery_exception' end where id=a.campaign_id;
 if p_status<>'accepted' then
  update public.brief_facebook_channels set paused_at=now(),last_error=p_code where city_id=a.city_id;
 end if;
 return true;
end $$;

revoke all on function public.brief_facebook_verify_worker(text),public.brief_facebook_claim(timestamptz),public.brief_facebook_payload(uuid,uuid),public.brief_facebook_finish(uuid,uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.brief_facebook_verify_worker(text),public.brief_facebook_claim(timestamptz),public.brief_facebook_payload(uuid,uuid),public.brief_facebook_finish(uuid,uuid,text,text,text) to service_role;
create or replace function public.brief_facebook_status()
returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object(
  'enabled',coalesce((select enabled from public.brief_facebook_policy where id),false),
  'configured_channels',(select count(*) from public.brief_facebook_channels),
  'eligible_channels',(select count(*) from public.brief_facebook_channels ch join public.brief_growth_markets g on g.city_id=ch.city_id join public.city_config c on c.id=ch.city_id where ch.mode='auto_calendar' and ch.paused_at is null and g.enabled and c.status='active' and c.site_domain=g.approved_host),
  'accepted_7d',(select count(*) from public.brief_facebook_attempts where status='accepted' and finished_at>=now()-interval '7 days'),
  'uncertain',(select count(*) from public.brief_facebook_attempts where status='uncertain' or (status='sending' and started_at<now()-interval '15 minutes')),
  'paused_channels',(select count(*) from public.brief_facebook_channels where paused_at is not null),
  'exceptions',coalesce((select jsonb_agg(to_jsonb(x)) from (select city_id,last_error,paused_at from public.brief_facebook_channels where paused_at is not null order by paused_at desc limit 20)x),'[]'::jsonb)
 )
$$;
revoke all on function public.brief_facebook_status() from public,anon,authenticated;
grant execute on function public.brief_facebook_status() to service_role;
notify pgrst,'reload schema';
commit;
