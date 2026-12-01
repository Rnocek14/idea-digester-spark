-- Runs after fixture + prepare SQL in a disposable database.
\set ON_ERROR_STOP on
\timing on
do $$
begin
  if (select count(*) from public.brief_growth_markets)<>1 or exists(select 1 from public.brief_growth_markets where enabled) then
    raise exception 'Pilot must be registered and disabled by default';
  end if;
  if has_table_privilege('anon','public.brief_growth_campaigns','select') or
     has_table_privilege('authenticated','public.brief_growth_campaigns','select') or
     has_function_privilege('anon','public.brief_growth_plan(integer,timestamptz)','execute') or
     has_function_privilege('authenticated','public.brief_growth_status()','execute') or
     not has_function_privilege('service_role','public.brief_growth_plan(integer,timestamptz)','execute') then
    raise exception 'Unexpected public access to growth control';
  end if;
end $$;
insert into public.brief_growth_markets(city_id,approved_host,enabled,next_run_at)
select id,case when id='wrong-host' then 'original.example.test' else site_domain end,id<>'disabled','2026-12-03T14:00:00Z'
from public.city_config where id<>'default';
update public.brief_growth_markets set enabled=true,next_run_at='2026-12-03T14:00:00Z' where city_id='default';

-- Valid source-backed event, same source/date duplicate, cross-city event,
-- and adversarial candidates that must never enter the review queue.
insert into public.content_queue(city_id,source_id,title,event_date,original_url,normalized_url,safety_level,status,geo_tier,is_sponsored,is_breaking,publish_date,metadata)
values
 ('default',gen_random_uuid(),'Library winter concert','2026-12-04','https://organizer.example.test/a','https://organizer.example.test/a','safe','published',1,false,false,'2026-12-02T12:00Z','{"original_event_date":"2026-12-04"}'),
 ('default',gen_random_uuid(),'Library winter concert duplicate','2026-12-04','https://organizer.example.test/a?dup=1','https://organizer.example.test/a','safe','auto_published',1,false,false,'2026-12-01T12:00Z','{"original_event_date":"2026-12-04"}'),
 ('east',gen_random_uuid(),'Eastville concert','2026-12-04','https://east-organizer.example.test/b',null,'safe','published',1,false,false,'2026-12-02T12:00Z','{"original_event_date":"2026-12-04"}'),
 ('default',gen_random_uuid(),'Conflicting date','2026-12-03','https://organizer.example.test/conflict',null,'safe','published',1,false,false,'2026-12-02T12:00Z','{"original_event_date":"2026-11-26"}'),
 ('default',gen_random_uuid(),'Cancelled concert','2026-12-03','https://organizer.example.test/cancelled',null,'safe','published',1,false,false,'2026-12-02T12:00Z','{"original_event_date":"2026-12-03"}'),
 ('default',gen_random_uuid(),'Paid promotion','2026-12-03','https://organizer.example.test/paid',null,'safe','published',1,true,false,'2026-12-02T12:00Z','{"original_event_date":"2026-12-03"}'),
 ('default',gen_random_uuid(),'Unpublished event','2026-12-03','https://organizer.example.test/unpublished',null,'safe','pending',1,false,false,'2026-12-02T12:00Z','{"original_event_date":"2026-12-03"}'),
 ('default',gen_random_uuid(),'Future publication','2026-12-03','https://organizer.example.test/future',null,'safe','published',1,false,false,'2026-12-07T12:00Z','{"original_event_date":"2026-12-03"}'),
 ('default',gen_random_uuid(),'Sensitive item','2026-12-03','https://organizer.example.test/sensitive',null,'sensitive','published',1,false,false,'2026-12-02T12:00Z','{"original_event_date":"2026-12-03"}'),
 ('default',gen_random_uuid(),'Out of area','2026-12-03','https://organizer.example.test/outside',null,'safe','published',0,false,false,'2026-12-02T12:00Z','{"original_event_date":"2026-12-03"}'),
 ('default',gen_random_uuid(),'Unknown date evidence','2026-12-03','https://organizer.example.test/unknown',null,'safe','published',1,false,false,'2026-12-02T12:00Z','{}'),
 ('default',gen_random_uuid(),'Breaking news','2026-12-03','https://organizer.example.test/breaking',null,'safe','published',1,false,true,'2026-12-02T12:00Z','{"original_event_date":"2026-12-03"}');

set role service_role;
do $$
declare result jsonb;
begin
  result:=public.brief_growth_plan(50,'2026-12-03T15:00:00Z');
  if (result->>'processed')::int<>5 or (result->>'drafts_created')::int<>4
    or (result->>'exceptions')::int<>2 or (result->>'deferred')::int<>1 then
    raise exception 'Unexpected batch result: %',result;
  end if;
  if exists(select 1 from public.brief_growth_campaigns where city_id not in ('default','east') or status<>'review_required') then
    raise exception 'Draft leaked to a disabled/paused/failed/early market or became publishable';
  end if;
  if not exists(select 1 from public.brief_growth_campaigns where city_id='default' and kind='event' and headline='Library winter concert' and target_url like 'https://lakegenevabrief.com/events/%?campaign=%') then raise exception 'Incorrect Lake Geneva source or link'; end if;
  if not exists(select 1 from public.brief_growth_campaigns where city_id='east' and kind='event' and headline='Eastville concert' and target_url like 'https://east.example.test/events/%?campaign=%') then raise exception 'Cross-city source or link'; end if;
  if exists(select 1 from public.brief_growth_campaigns c join public.content_queue q on q.id=c.source_story_id where c.city_id<>q.city_id) then raise exception 'Cross-city source leak'; end if;
  if (public.brief_growth_plan(50,'2026-12-03T15:00:00Z')->>'drafts_created')::int<>0 then raise exception 'Duplicate same-day plan'; end if;
  if (select count(*) from public.brief_growth_runs where city_id='default')<>1 then raise exception 'Duplicate city-date job'; end if;
  if (select next_run_at from public.brief_growth_markets where city_id='west')<>'2026-12-03T16:00:00Z'::timestamptz then raise exception 'Wrong local 8am boundary'; end if;
  result:=public.brief_growth_plan(50,'2026-12-03T16:00:00Z');
  if not exists(select 1 from public.brief_growth_campaigns where city_id='west' and kind='weekly_discovery') then raise exception 'Deferred market never planned'; end if;
  if (public.brief_growth_plan(50,'2026-12-04T16:00:00Z')->>'drafts_created')::int<>0 then raise exception 'Repeated source or weekly campaign'; end if;
  perform public.brief_growth_plan(50,'2026-12-05T16:00:00Z');
  if exists(select 1 from public.brief_growth_campaigns where expires_at<='2026-12-05T16:00:00Z' and status='review_required') then raise exception 'Expired review item still active'; end if;
  if not exists(select 1 from public.brief_growth_markets where city_id='bad-zone' and last_status='error' and consecutive_failures>=3) then raise exception 'Failure state not persisted'; end if;
  if (public.brief_growth_status()->>'mode')<>'review_only' then raise exception 'Control mode unsafe'; end if;
end $$;
reset role;

-- A 1,000-city synthetic scheduler test. No network, external providers,
-- production rows, email addresses or real city domains are used.
update public.brief_growth_markets set enabled=false;
insert into public.city_config
select 'synthetic-'||g, 'Synthetic '||g, 'Synthetic '||g||' Brief','market'||g||'.example.test','America/Chicago','active' from generate_series(1,1000)g;
insert into public.brief_growth_markets(city_id,approved_host,enabled,next_run_at)
select id,site_domain,true,'2026-12-10T14:00:00Z' from public.city_config where id like 'synthetic-%';
set role service_role;
do $$
declare n int; result jsonb; started timestamptz:=clock_timestamp();
begin
  for n in 1..20 loop
    result:=public.brief_growth_plan(50,'2026-12-10T14:00:00Z');
    if (result->>'processed')::int<>50 or (result->>'drafts_created')::int<>50 or (result->>'exceptions')::int<>0 then
      raise exception 'Synthetic batch % failed: %',n,result;
    end if;
  end loop;
  if (select count(*) from public.brief_growth_campaigns where city_id like 'synthetic-%')<>1000 then raise exception 'Synthetic campaigns missing'; end if;
  if (select count(*) from public.brief_growth_runs where city_id like 'synthetic-%')<>1000 then raise exception 'Synthetic jobs missing'; end if;
  if (public.brief_growth_plan(50,'2026-12-10T14:00:00Z')->>'processed')::int<>0 then raise exception 'Synthetic jobs repeated'; end if;
  if exists(select 1 from public.brief_growth_campaigns where city_id like 'synthetic-%' and (kind<>'weekly_discovery' or status<>'review_required' or source_story_id is not null)) then raise exception 'Synthetic planner invented events or published'; end if;
  raise notice 'PASS: 1000 isolated markets, 20 bounded batches, % elapsed (synthetic fixture, not production benchmark)',clock_timestamp()-started;
end $$;
reset role;
\echo 'PASS: planner city isolation, evidence, idempotency, expiry, timezone, failure isolation, access, and 1000-market fixture'
