create schema if not exists brief_ops;
revoke all on schema brief_ops from public, anon, authenticated;

create or replace function brief_ops.refresh_daily_source_digest(p_day date default ((now() at time zone 'America/Chicago')::date))
returns jsonb language plpgsql security invoker set search_path=pg_catalog,public as $$
declare
 headlines text; events_today text; events_next text; ids uuid[]; n integer; body_text text; changed integer;
begin
 if p_day <> (now() at time zone 'America/Chicago')::date then raise exception 'Only the current local edition can be refreshed'; end if;
 with selected as (
   select id,title,publish_date from public.content_queue
   where city_id='default' and status in ('published','auto_published') and safety_level='safe'
     and category in ('news','civic','community','schools','dining','real-estate')
     and event_date is null and publish_date >= ((p_day-2)::timestamp at time zone 'America/Chicago')
     and publish_date<=now()
     and public.brief_editorial_locality(city_id,title,content,category,original_url)>0
     and title !~* '\m(obituaries|homicide|shooting|murder|trial|top stories)\M'
   order by case when geo_tier=1 then 0 else 1 end,publish_date desc,priority_score desc nulls last,id limit 3
 ) select string_agg(regexp_replace(title,'[[:space:]]+',' ','g'),'; ' order by publish_date desc,id),coalesce(array_agg(id order by publish_date desc,id),'{}'::uuid[]),count(*) into headlines,ids,n from selected;

 with eligible as (
   select distinct on (event_date,lower(regexp_replace(title,'[^[:alnum:]]','','g')))
     title,event_date,event_time,priority_score,metadata
   from public.content_queue
   where city_id='default' and status in ('published','auto_published') and safety_level='safe'
     and category in ('events','nightlife','dining')
     and event_date between p_day and p_day+1
     and metadata->>'original_event_date'=event_date::text
     and title !~* '\m(cancelled|canceled|postponed|rescheduled)\M'
     and public.brief_editorial_locality(city_id,title,content,category,original_url)>0
   order by event_date,lower(regexp_replace(title,'[^[:alnum:]]','','g')),priority_score desc nulls last,id
 ), ranked as (
   select *,row_number() over(partition by event_date order by priority_score desc nulls last,title) rank from eligible
 )
 select string_agg(title,'; ' order by rank) filter(where event_date=p_day and rank<=4),
        string_agg(title,'; ' order by rank) filter(where event_date=p_day+1 and rank<=3)
 into events_today,events_next from ranked;

 body_text:=concat_ws(E'\n\n',
 case when headlines is not null then 'Recent local headlines: '||headlines||'.' else 'No new verified local news headlines have been selected yet.' end,
 case when events_today is not null then 'On today’s calendar: '||events_today||'.' end,
 case when events_next is not null then 'Coming up tomorrow: '||events_next||'.' end,
 'See the linked local stories and event listings for details; confirm schedules with organizers.');
 insert into public.daily_briefs(city_id,brief_date,body,mentioned_story_ids,is_quiet_day,model,prompt_version,status,generation_error)
 values('default',p_day,body_text,ids,n=0 and events_today is null,'source_verified_digest','source_digest_v1','published',null)
 on conflict(city_id,brief_date) do update set body=excluded.body,mentioned_story_ids=excluded.mentioned_story_ids,is_quiet_day=excluded.is_quiet_day,model=excluded.model,prompt_version=excluded.prompt_version,status=excluded.status,generation_error=null
 where (daily_briefs.status <> 'published' or daily_briefs.model in ('source_headlines','source_verified_digest') or coalesce(trim(daily_briefs.body),'')='')
   and (daily_briefs.body is distinct from excluded.body or daily_briefs.model is distinct from excluded.model or daily_briefs.status is distinct from excluded.status);
 get diagnostics changed=row_count;
 return jsonb_build_object('date',p_day,'changed',changed,'news_count',n,'today_events',events_today is not null,'tomorrow_events',events_next is not null);
end $$;

create or replace function brief_ops.audit_coverage()
returns jsonb language plpgsql security invoker set search_path=pg_catalog,public as $$
declare report jsonb; day_ct date := (now() at time zone 'America/Chicago')::date;
begin
 select jsonb_build_object(
 'date',day_ct,
 'sources_total',(select count(*) from public.sources where city_id='default'),
 'sources_active',(select count(*) from public.sources where city_id='default' and status='active'),
 'sources_nonempty_7d',(select count(*) from public.sources where city_id='default' and last_nonzero_run_at>now()-interval '7 days'),
 'primary_source_gaps',(select coalesce(jsonb_agg(jsonb_build_object('name',name,'status',status,'last_success',last_successful_fetch_at,'health',health_severity) order by name),'[]'::jsonb) from public.sources where city_id='default' and name ~* 'City of Lake Geneva Calendar|Badger High School News|Lake Geneva School District News|Public Library Events|Downtown Lake Geneva Events|Williams Bay Village News|Fontana Village News|Walworth County Newsroom|Walworth County Sheriff Press Releases|Visit Lake Geneva.*Events' and (status<>'active' or last_successful_fetch_at is null or last_successful_fetch_at<now()-interval '7 days' or health_severity='critical')),
 'published_by_category_7d',(select coalesce(jsonb_object_agg(category,n),'{}'::jsonb) from (select category,count(*) n from public.content_queue where city_id='default' and status in ('published','auto_published') and publish_date>now()-interval '7 days' and category is not null group by category) counts),
 'unverified_public_stories',(select count(*) from public.content_queue where city_id='default' and status in ('published','auto_published') and coalesce(source_type,'sourced')='sourced' and public.brief_editorial_locality(city_id,title,content,category,original_url)=0),
 'editorial_review_count',(select count(*) from public.content_queue where city_id='default' and status='pending_review' and hold_reason like 'editorial_%'),
 'verified_calendar_7d',(select count(*) from public.content_queue where city_id='default' and status in ('published','auto_published') and safety_level='safe' and event_date between day_ct and day_ct+7 and category in ('events','dining','nightlife') and metadata->>'original_event_date'=event_date::text),
 'daily_brief_status',(select status from public.daily_briefs where city_id='default' and brief_date=day_ct)
 ) into report;
 if not exists(select 1 from public.activity_log where entity_type='editorial_coverage' and action='daily_coverage_audit' and details->>'date'=day_ct::text) then
 insert into public.activity_log(actor_type,entity_type,action,message,details) values('system','editorial_coverage','daily_coverage_audit','Local source health and coverage-gap report',report);
 end if;
 return report;
end $$;
revoke all on all functions in schema brief_ops from public,anon,authenticated;

create or replace function public.brief_prevent_unverified_incidents()
returns trigger language plpgsql security invoker set search_path=pg_catalog,public as $$
declare story public.content_queue%rowtype;
begin
 if new.city_id is distinct from 'default' or new.status not in ('active','developing','monitoring','resolved') then return new; end if;
 if new.source='backfill' and new.source_story_id is not null then
 select * into story from public.content_queue where id=new.source_story_id;
 if not found or public.brief_editorial_locality(story.city_id,story.title,story.content,story.category,story.original_url)=0 then
  new.status:='pending_review';new.hold_reason:='editorial_no_source_locality';
 end if;
 elsif new.source='spotcrime' and lower(coalesce(new.title,''))='other in walworth county' and lower(coalesce(new.location,''))='walworth county' and (new.lat is null or new.lon is null) then
  new.status:='pending_review';new.hold_reason:='editorial_unverified_location';
 end if;
 return new;
end $$;
create trigger brief_prevent_unverified_incidents before insert or update of status,source_story_id,location,lat,lon on public.incidents for each row execute function public.brief_prevent_unverified_incidents();

create or replace function public.brief_block_quarantined_post()
returns trigger language plpgsql security invoker set search_path=pg_catalog,public as $$
declare s text; h text;
begin
 if new.story_id is null or new.status not in ('pending','queued','failed','simulated') then return new; end if;
 select status,hold_reason into s,h from public.content_queue where id=new.story_id;
 if s in ('rejected','blocked','expired') or (s='pending_review' and h like 'editorial_%') then
  new.status:='blocked';new.error_message:='Editorial guard: linked story is not eligible for distribution';
 end if;
 return new;
end $$;
create trigger brief_block_quarantined_post before insert or update of status,story_id on public.post_queue for each row execute function public.brief_block_quarantined_post();

select cron.schedule('brief-source-digest-fallback-v1','15 * * * *',
 $$select case when extract(hour from now() at time zone 'America/Chicago') between 6 and 20 then brief_ops.refresh_daily_source_digest() else null end$$);
select cron.schedule('brief-coverage-audit-v1','35 * * * *',
 $$select case when extract(hour from now() at time zone 'America/Chicago')=12 then brief_ops.audit_coverage() else null end$$);
