-- Additive confirmed opt-in schema. Disabled by default.
-- Retains existing subscribers and all unsubscribe states. No outbound calls.
begin;
set local lock_timeout='5s';
set local statement_timeout='30s';

create table if not exists public.brief_signup_policy (
 id boolean primary key default true check(id),
 requests_enabled boolean not null default false,
 daily_max integer not null default 50 check(daily_max between 1 and 1000)
);
insert into public.brief_signup_policy(id) values(true) on conflict do nothing;

create table if not exists public.brief_signup_challenges (
 id uuid primary key default gen_random_uuid(),
 city_id text not null references public.city_config(id) on delete restrict,
 email text not null check(length(email)<=254 and email=lower(btrim(email))),
 source text not null check(source ~ '^(campaign:)?[a-z0-9][a-z0-9-]{0,47}$'),
 referral text check(referral ~ '^[A-Za-z0-9_-]{1,64}$'),
 token_hash text not null unique check(token_hash ~ '^[a-f0-9]{64}$'),
 challenge_hash text not null unique check(challenge_hash ~ '^[a-f0-9]{64}$'),
 consent_version text not null default 'weekly-v1' check(consent_version='weekly-v1'),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null,
 consumed_at timestamptz,
 delivery_state text not null default 'reserved' check(delivery_state in ('reserved','accepted','failed','uncertain')),
 provider_id text check(length(provider_id)<=128),
 check(expires_at>created_at),
 check(delivery_state<>'accepted' or provider_id is not null)
);
create index if not exists brief_signup_email_recent_idx on public.brief_signup_challenges(email,created_at desc);
create index if not exists brief_signup_recent_idx on public.brief_signup_challenges(created_at);
create table if not exists public.brief_signup_confirmations (
 subscriber_id uuid primary key references public.subscribers(id) on delete cascade,
 city_id text not null references public.city_config(id) on delete restrict,
 source text not null,
 consent_version text not null check(consent_version='weekly-v1'),
 confirmed_at timestamptz not null default now()
);
create index if not exists brief_signup_confirmations_recent_idx on public.brief_signup_confirmations(city_id,confirmed_at desc);
alter table public.brief_signup_policy enable row level security;
alter table public.brief_signup_challenges enable row level security;
alter table public.brief_signup_confirmations enable row level security;
revoke all on public.brief_signup_policy,public.brief_signup_challenges,public.brief_signup_confirmations from public,anon,authenticated;
grant select,insert,update,delete on public.brief_signup_challenges to service_role;
grant select,update on public.brief_signup_policy to service_role;
grant select,insert on public.brief_signup_confirmations to service_role;

-- Only the trusted edge handler calls this after validating the bot token.
-- Serializing the policy row makes the global rolling cap and address cooldown
-- atomic, including simultaneous requests. No arbitrary client timestamps.
create or replace function public.brief_signup_claim(
 p_city_id text,p_email text,p_source text,p_referral text,p_token_hash text,p_challenge_hash text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare pol record; request_id uuid; t timestamptz:=now();
begin
 if p_city_id is distinct from 'default' or p_email is null or p_email<>lower(btrim(p_email))
 or length(p_email)>254 or p_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
 or p_source is null or p_source !~ '^(campaign:)?[a-z0-9][a-z0-9-]{0,47}$'
 or (p_referral is not null and p_referral !~ '^[A-Za-z0-9_-]{1,64}$')
 or p_token_hash is null or p_token_hash !~ '^[a-f0-9]{64}$'
 or p_challenge_hash is null or p_challenge_hash !~ '^[a-f0-9]{64}$' then
  return jsonb_build_object('outcome','invalid');
 end if;
 select * into pol from public.brief_signup_policy where id for update;
 if not found or not pol.requests_enabled then return jsonb_build_object('outcome','paused'); end if;
 if not exists(select 1 from public.city_config where id=p_city_id and site_domain='lakegenevabrief.com' and status='active') then
  return jsonb_build_object('outcome','paused');
 end if;
 if (select count(*) from public.brief_signup_challenges where created_at>=t-interval '24 hours')>=pol.daily_max then
  return jsonb_build_object('outcome','limited');
 end if;
 -- Never look up/return status to a public caller. Suppress ALL existing
 -- addresses, including unsubscribed/bounced, across the legacy audience.
 if exists(select 1 from public.subscribers where lower(btrim(email))=p_email)
 or exists(select 1 from public.brief_signup_challenges where email=p_email and created_at>=t-interval '24 hours')
 or exists(select 1 from public.brief_signup_challenges where challenge_hash=p_challenge_hash) then
  return jsonb_build_object('outcome','suppressed');
 end if;
 insert into public.brief_signup_challenges(city_id,email,source,referral,token_hash,challenge_hash,expires_at,created_at)
 values(p_city_id,p_email,p_source,p_referral,p_token_hash,p_challenge_hash,t+interval '24 hours',t)
 on conflict do nothing returning id into request_id;
 if request_id is null then return jsonb_build_object('outcome','suppressed'); end if;
 return jsonb_build_object('outcome','reserved','request_id',request_id);
end $$;

create or replace function public.brief_signup_finish(p_request_id uuid,p_state text,p_provider_id text default null)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
 if p_state is null or p_state not in ('accepted','failed','uncertain') or
 (p_state='accepted' and (p_provider_id is null or length(p_provider_id) not between 1 and 128))
 or (p_state<>'accepted' and p_provider_id is not null) then return false; end if;
 update public.brief_signup_challenges set delivery_state=p_state,provider_id=p_provider_id
 where id=p_request_id and delivery_state='reserved';
 return found;
end $$;

create or replace function public.brief_signup_confirm(p_city_id text,p_token_hash text)
returns boolean language plpgsql security invoker set search_path='' as $$
declare c record; subscriber uuid; t timestamptz:=now();
begin
 if p_city_id is distinct from 'default' or p_token_hash is null or p_token_hash !~ '^[a-f0-9]{64}$' then return false; end if;
 select * into c from public.brief_signup_challenges
 where token_hash=p_token_hash and city_id=p_city_id and expires_at>t and consumed_at is null
 and delivery_state<>'failed' for update;
 if not found then return false; end if;
 -- A request never overrides a later unsubscribe or other existing row.
 -- Retain the original legacy NULL UUID mapping until audience migration.
 if exists(select 1 from public.subscribers where lower(btrim(email))=c.email) then
  update public.brief_signup_challenges set consumed_at=t where id=c.id;
  return false;
 end if;
 insert into public.subscribers(email,city_id,status,source,referred_by_code,subscribed_at)
 values(c.email,null,'active',c.source,c.referral,t)
 on conflict do nothing returning id into subscriber;
 update public.brief_signup_challenges set consumed_at=t where id=c.id;
 if subscriber is null then return false; end if;
 insert into public.brief_signup_confirmations(subscriber_id,city_id,source,consent_version,confirmed_at)
 values(subscriber,c.city_id,c.source,c.consent_version,t);
 return true;
end $$;

-- Aggregate only. A successful request is not a confirmed reader.
create or replace function public.brief_signup_status()
returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object(
 'pilot_city','default',
 'requests_enabled',coalesce((select requests_enabled from public.brief_signup_policy where id),false),
 'daily_max',(select daily_max from public.brief_signup_policy where id),
 'reserved_24h',(select count(*) from public.brief_signup_challenges where created_at>=now()-interval '24 hours'),
 'requests_7d',(select count(*) from public.brief_signup_challenges where created_at>=now()-interval '7 days'),
 'provider_accepted_7d',(select count(*) from public.brief_signup_challenges where delivery_state='accepted' and created_at>=now()-interval '7 days'),
 'unresolved_7d',(select count(*) from public.brief_signup_challenges where created_at>=now()-interval '7 days' and (delivery_state in ('failed','uncertain') or (delivery_state='reserved' and created_at<now()-interval '10 minutes'))),
 'confirmed_7d',(select count(*) from public.brief_signup_confirmations where city_id='default' and confirmed_at>=now()-interval '7 days'),
 'confirmed_active',(select count(*) from public.brief_signup_confirmations c join public.subscribers s on s.id=c.subscriber_id where c.city_id='default' and s.status='active' and s.city_id is null),
 'legacy_active',(select count(*) from public.subscribers s where s.status='active' and s.city_id is null and not exists(select 1 from public.brief_signup_confirmations c where c.subscriber_id=s.id)),
 'sources_7d',coalesce((select jsonb_agg(to_jsonb(x)) from (select source,count(*) count from public.brief_signup_confirmations where city_id='default' and confirmed_at>=now()-interval '7 days' group by source order by count(*) desc,source limit 20)x),'[]'::jsonb)
 )
$$;
create or replace function public.brief_signup_cleanup()
returns integer language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
 with old as(select id from public.brief_signup_challenges where created_at<now()-interval '7 days' order by created_at limit 5000 for update skip locked)
 delete from public.brief_signup_challenges c using old where c.id=old.id;
 get diagnostics n=row_count;return n;
end $$;
revoke all on function public.brief_signup_claim(text,text,text,text,text,text),public.brief_signup_finish(uuid,text,text),public.brief_signup_confirm(text,text),public.brief_signup_status(),public.brief_signup_cleanup() from public,anon,authenticated;
grant execute on function public.brief_signup_claim(text,text,text,text,text,text),public.brief_signup_finish(uuid,text,text),public.brief_signup_confirm(text,text),public.brief_signup_status(),public.brief_signup_cleanup() to service_role;
notify pgrst,'reload schema';
commit;
