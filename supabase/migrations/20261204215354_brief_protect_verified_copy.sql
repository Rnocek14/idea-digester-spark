create or replace function public.brief_preserve_verified_copy()
returns trigger language plpgsql security invoker set search_path=pg_catalog,public as $$
declare facts text; schedule_text text;
begin
 if new.city_id is distinct from 'default' or new.status not in ('published','auto_published') then return new; end if;
 if tg_op='UPDATE' then
  if old.metadata->>'editorial_verified_at' is not null
     and new.metadata->>'editorial_verified_at' is not distinct from old.metadata->>'editorial_verified_at'
     and new.title is not distinct from old.title and new.content is not distinct from old.content
     and new.event_date is not distinct from old.event_date and new.event_time is not distinct from old.event_time
     and new.original_url is not distinct from old.original_url then
   new.summary:=old.summary;new.content_website:=old.content_website;
   new.content_lg_base:=old.content_lg_base;new.content_newsletter:=old.content_newsletter;
   new.content_facebook:=old.content_facebook;new.content_instagram:=old.content_instagram;
   new.content_x:=old.content_x;new.voice_version:=old.voice_version;
   return new;
  end if;
 end if;
 -- The civic calendar importer provides structured dates, but often only a
 -- title as source text. Never let a writing model invent the missing details.
 if new.decision_path='city_calendar_auto_publish'
    and new.event_date is not null and new.metadata->>'editorial_verified_at' is null
    and new.original_url ~* '^https?://(www\.)?cityoflakegeneva\.gov/Calendar\.aspx\?' then
   schedule_text:=to_char(new.event_date,'FMDay, FMMonth FMDD, YYYY');
   if new.event_time ~ '^(0[0-9]|1[0-9]|2[0-3]):[0-5][0-9]$' then
    schedule_text:=schedule_text||' at '||to_char(new.event_time::time,'FMHH12:MI AM');
   end if;
   facts:=new.title||' is listed on the City of Lake Geneva calendar for '||schedule_text||'. See the official city calendar for location, agenda and current details.';
   new.summary:=facts;new.content_website:=facts;new.content_lg_base:=facts;
   new.content_newsletter:=facts;new.content_facebook:=facts;new.content_instagram:=facts;new.content_x:=facts;
   new.voice_version:='structured_city_calendar_v1';
   new.metadata:=coalesce(new.metadata,'{}'::jsonb)||jsonb_build_object('original_event_date',new.event_date::text,'verification','official_calendar_structured_date');
 end if;
 return new;
end $$;
create trigger zz_brief_preserve_verified_copy before insert or update on public.content_queue for each row execute function public.brief_preserve_verified_copy();
