-- Reviewed additive schema. Apply only after isolated PostgreSQL checks pass.
-- No scheduler is activated, no existing editorial or subscriber rows are changed.
begin;
set local lock_timeout='5s';
set local statement_timeout='30s';

create table if not exists public.brief_growth_markets (
  city_id text primary key references public.city_config(id) on delete restrict,
  approved_host text not null check (approved_host ~ '^[a-z0-9]([a-z0-9.-]*[a-z0-9])?\.[a-z]{2,63}$' and approved_host not like '%..%'),
  enabled boolean not null default false,
  next_run_at timestamptz not null default now(),
  last_run_at timestamptz,
  last_status text not null default 'idle' check(last_status in ('idle','scheduled','planned','no_content','blocked','error')),
  last_error text,
  consecutive_failures integer not null default 0 check(consecutive_failures>=0),
  updated_at timestamptz not null default now()
);
create index if not exists brief_growth_markets_due_idx on public.brief_growth_markets(next_run_at,city_id) where enabled;

create table if not exists public.brief_growth_runs (
  city_id text not null references public.brief_growth_markets(city_id) on delete restrict,
  local_date date not null,
  started_at timestamptz not null,
  finished_at timestamptz,
  outcome text not null check(outcome in ('planning','planned','no_content')),
  draft_count integer not null default 0 check(draft_count between 0 and 2),
  primary key(city_id,local_date)
);
create table if not exists public.brief_growth_campaigns (
  id uuid primary key default gen_random_uuid(),
  city_id text not null,
  local_date date not null,
  kind text not null check(kind in ('event','weekly_discovery')),
  dedupe_key text not null,
  headline text not null,
  copy_text text not null,
  target_url text not null,
  source_story_id uuid references public.content_queue(id) on delete set null,
  provenance_url text,
  asset_spec jsonb not null,
  expires_at timestamptz not null,
  status text not null default 'review_required' check(status in ('review_required','expired','rejected')),
  created_at timestamptz not null default now(),
  foreign key(city_id,local_date) references public.brief_growth_runs(city_id,local_date) on delete restrict,
  unique(city_id,dedupe_key),
  unique(city_id,local_date,kind)
);
create index if not exists brief_growth_campaigns_review_idx on public.brief_growth_campaigns(expires_at,created_at desc) where status='review_required';

alter table public.brief_growth_markets enable row level security;
alter table public.brief_growth_runs enable row level security;
alter table public.brief_growth_campaigns enable row level security;
revoke all on public.brief_growth_markets,public.brief_growth_runs,public.brief_growth_campaigns from public,anon,authenticated;
grant select,insert,update on public.brief_growth_markets,public.brief_growth_runs,public.brief_growth_campaigns to service_role;

-- Register the existing pilot but leave it disabled. No other city is silently enrolled.
insert into public.brief_growth_markets(city_id,approved_host)
select id,'lakegenevabrief.com' from public.city_config where id='default' and site_domain='lakegenevabrief.com'
on conflict(city_id) do nothing;

-- A single bounded planner processes due markets. Database row locks and
-- uniqueness provide idempotency even if scheduled and manual runs overlap.
-- This function does not call an HTTP endpoint, AI provider, or social account.
create or replace function public.brief_growth_plan(p_limit integer default 50,p_now timestamptz default now())
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  m record;
  d date;
  local_at timestamp;
  next_at timestamptz;
  n integer;
  inserted integer;
  total integer:=0;
  drafted integer:=0;
  empty_count integer:=0;
  failed integer:=0;
  deferred integer:=0;
  ev record;
  title_text text;
  dedupe text;
  target text;
begin
  if p_limit is null or p_limit<1 or p_limit>100 or p_now is null then
    raise exception 'Invalid planner arguments';
  end if;
  -- Old review cards disappear from the actionable queue even if cleanup is delayed.
  with expired as (
    select id from public.brief_growth_campaigns
    where status='review_required' and expires_at<=p_now
    order by expires_at limit 500 for update skip locked
  )
  update public.brief_growth_campaigns c set status='expired' from expired e where c.id=e.id;

  for m in
    select g.city_id,g.approved_host,g.consecutive_failures,c.city_name,c.site_name,c.site_domain,c.timezone
    from public.brief_growth_markets g join public.city_config c on c.id=g.city_id
    where g.enabled and c.status='active' and g.next_run_at<=p_now
    order by g.next_run_at,g.city_id
    limit p_limit for update of g skip locked
  loop
    total:=total+1;
    begin
      if m.site_domain is distinct from m.approved_host or coalesce(btrim(m.city_name),'')='' or coalesce(btrim(m.site_name),'')='' then
        update public.brief_growth_markets set last_status='blocked',last_error='identity_requires_review',last_run_at=p_now,next_run_at=p_now+interval '1 day',updated_at=p_now where city_id=m.city_id;
        failed:=failed+1;
        continue;
      end if;
      if m.timezone is null or not exists(select 1 from pg_catalog.pg_timezone_names where name=m.timezone) then
        raise exception 'Invalid city timezone';
      end if;
      local_at:=p_now at time zone m.timezone;
      d:=local_at::date;
      next_at:=((d+1)+time '08:00') at time zone m.timezone;
      if local_at::time<time '08:00' or local_at::time>=time '20:00' then
        update public.brief_growth_markets set last_status='scheduled',last_error=null,
          next_run_at=case when local_at::time<time '08:00' then (d+time '08:00') at time zone m.timezone else next_at end,updated_at=p_now
        where city_id=m.city_id;
        deferred:=deferred+1;
        continue;
      end if;

      insert into public.brief_growth_runs(city_id,local_date,started_at,outcome)
      values(m.city_id,d,p_now,'planning') on conflict(city_id,local_date) do nothing;
      get diagnostics inserted=row_count;
      if inserted=0 then
        update public.brief_growth_markets set next_run_at=next_at,updated_at=p_now where city_id=m.city_id;
        deferred:=deferred+1;
        continue;
      end if;
      n:=0;

      -- Use only an existing public, safe, nonsponsored local event, with
      -- recorded organizer-date evidence OR explicit human review.
      -- Never substitute generated summaries, stock photos or invented venues.
      select q.id,q.title,q.event_date,q.original_url,q.normalized_url
      into ev from public.content_queue q
      where q.city_id=m.city_id and q.geo_tier=1 and q.safety_level='safe'
        and q.status in ('published','auto_published')
        and q.is_sponsored is false and q.is_breaking is false
        and q.source_id is not null and q.original_url like 'https://%'
        and q.publish_date<=p_now and q.event_date between d and d+7
        and (q.metadata->>'original_event_date'=q.event_date::text or (q.reviewed_at is not null and q.reviewed_by is not null and q.status='published'))
        and length(btrim(q.title)) between 3 and 180
        and q.title !~* '(^|[[:space:][:punct:]])(cancelled|canceled|postponed|rescheduled)([[:space:][:punct:]]|$)'
        and not exists (
          select 1 from public.brief_growth_campaigns old
          where old.city_id=q.city_id
          and (old.source_story_id=q.id or old.dedupe_key='event:'||md5(lower(btrim(coalesce(nullif(q.normalized_url,''),q.original_url)))||'|'||q.event_date::text))
        )
      order by q.event_date,q.publish_date desc,q.id
      limit 1;
      if found then
        title_text:=btrim(regexp_replace(ev.title,'[[:cntrl:][:space:]]+',' ','g'));
        dedupe:='event:'||md5(lower(btrim(coalesce(nullif(ev.normalized_url,''),ev.original_url)))||'|'||ev.event_date::text);
        target:='https://'||m.approved_host||'/events/'||ev.id::text||'?campaign=growth-event-'||substr(md5(ev.id::text),1,12);
        insert into public.brief_growth_campaigns(city_id,local_date,kind,dedupe_key,headline,copy_text,target_url,source_story_id,provenance_url,asset_spec,expires_at,created_at)
        values(m.city_id,d,'event',dedupe,title_text,
          title_text||E'\n\nListed for '||to_char(ev.event_date,'FMMonth FMDD, YYYY')||'. Check the organizer for current details.\n\n'||target,
          target,ev.id,ev.original_url,
          jsonb_build_object('template','event-card-v1','city_id',m.city_id,'brand',m.site_name,'headline',title_text,'date',ev.event_date,'image_policy','text_only','format','1080x1080'),
          ((least(ev.event_date,d+1)+1)+time '00:00') at time zone m.timezone,p_now)
        on conflict do nothing;
        get diagnostics inserted=row_count;
        n:=n+inserted;
      end if;

      -- One Thursday calendar invitation per city/week, not a fabricated
      -- weekend roundup. With one event draft, total daily maximum is two.
      if extract(isodow from d)=4 then
        target:='https://'||m.approved_host||'/events?campaign=growth-weekly-'||to_char(d,'YYYYMMDD');
        insert into public.brief_growth_campaigns(city_id,local_date,kind,dedupe_key,headline,copy_text,target_url,asset_spec,expires_at,created_at)
        values(m.city_id,d,'weekly_discovery','week:'||to_char(d,'IYYY-IW'),'Make local plans',
          'Making plans in '||m.city_name||'? Explore the local calendar and check organizer listings for current times and availability.'||E'\n\n'||target,
          target,jsonb_build_object('template','calendar-card-v1','city_id',m.city_id,'brand',m.site_name,'headline','Make local plans','image_policy','text_only','format','1080x1080'),
          ((d+2)+time '00:00') at time zone m.timezone,p_now)
        on conflict do nothing;
        get diagnostics inserted=row_count;
        n:=n+inserted;
      end if;
      update public.brief_growth_runs set finished_at=p_now,outcome=case when n>0 then 'planned' else 'no_content' end,draft_count=n where city_id=m.city_id and local_date=d;
      update public.brief_growth_markets set last_run_at=p_now,last_status=case when n>0 then 'planned' else 'no_content' end,last_error=null,consecutive_failures=0,next_run_at=next_at,updated_at=p_now where city_id=m.city_id;
      drafted:=drafted+n;
      if n=0 then empty_count:=empty_count+1; end if;
    exception when others then
      -- This city's writes are rolled back, not those of other markets.
      -- Bound retries; do not let a bad market starve the rest.
      update public.brief_growth_markets set last_run_at=p_now,last_status='error',last_error='planner_sqlstate_'||sqlstate,
        consecutive_failures=consecutive_failures+1,
        next_run_at=p_now+case when m.consecutive_failures>=2 then interval '1 day' else interval '30 minutes' end,
        updated_at=p_now where city_id=m.city_id;
      failed:=failed+1;
    end;
  end loop;
  return jsonb_build_object('processed',total,'drafts_created',drafted,'no_content',empty_count,'exceptions',failed,'deferred',deferred,'mode','review_only');
end $$;

create or replace function public.brief_growth_status()
returns jsonb language sql stable security invoker set search_path='' as $$
  select jsonb_build_object(
    'mode','review_only',
    'configured_markets',(select count(*) from public.brief_growth_markets),
    'enabled_markets',(select count(*) from public.brief_growth_markets g join public.city_config c on c.id=g.city_id where g.enabled and c.status='active'),
    'due_markets',(select count(*) from public.brief_growth_markets g join public.city_config c on c.id=g.city_id where g.enabled and c.status='active' and g.next_run_at<=now()),
    'review_count',(select count(*) from public.brief_growth_campaigns where status='review_required' and expires_at>now()),
    'drafted_24h',(select count(*) from public.brief_growth_campaigns where created_at>=now()-interval '24 hours'),
    'exceptions_count',(select count(*) from public.brief_growth_markets where enabled and last_status in ('error','blocked')),
    'exceptions',coalesce((select jsonb_agg(to_jsonb(x)) from (select city_id,last_status,last_error,next_run_at from public.brief_growth_markets where enabled and last_status in ('error','blocked') order by last_run_at desc nulls last limit 20)x),'[]'::jsonb),
    'drafts',coalesce((select jsonb_agg(to_jsonb(x)) from (select id,city_id,local_date,kind,headline,copy_text,target_url,provenance_url,expires_at from public.brief_growth_campaigns where status='review_required' and expires_at>now() order by created_at desc,id limit 20)x),'[]'::jsonb)
  )
$$;
revoke all on function public.brief_growth_plan(integer,timestamptz) from public,anon,authenticated;
revoke all on function public.brief_growth_status() from public,anon,authenticated;
grant execute on function public.brief_growth_plan(integer,timestamptz),public.brief_growth_status() to service_role;
notify pgrst,'reload schema';
commit;
