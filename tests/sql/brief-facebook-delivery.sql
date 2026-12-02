-- Disposable test database after growth planner and synthetic tests.
\set ON_ERROR_STOP on
update public.brief_growth_markets set enabled=false;
update public.brief_growth_markets set enabled=true where city_id='default';
-- Pick a real timezone where now is inside the configured local posting
-- window, so this fixture is independent of the hour CI happens to run.
update public.city_config set timezone=(
 select name from pg_timezone_names where name like 'Etc/%'
 and (now() at time zone name)::time between time '10:00' and time '16:00'
 order by name limit 1
) where id='default';
insert into public.brief_facebook_channels(city_id,page_id,vault_secret_id,mode,verified_at,enabled_at)
values('default','123','11111111-1111-4111-8111-111111111111','auto_calendar',now()-interval '1 day',now()-interval '1 hour');
-- Historical planner rows are all expired or older than activation; create
-- one new fixture campaign and one eligible-looking preactivation backlog.
insert into public.brief_growth_runs(city_id,local_date,started_at,outcome,draft_count)
values('default','2099-01-01',now(),'planned',2),('default','2099-01-08',now(),'planned',1)
on conflict do nothing;
insert into public.brief_growth_campaigns(city_id,local_date,kind,dedupe_key,headline,copy_text,target_url,asset_spec,expires_at,created_at)
values
 ('default','2099-01-01','weekly_discovery','test-fresh','Fresh calendar','Make local plans.','https://lakegenevabrief.com/events?campaign=growth-weekly-20990101','{}',now()+interval '2 days',now()-interval '10 minutes'),
 ('default','2099-01-08','weekly_discovery','test-backlog','Old calendar','Old edition.','https://lakegenevabrief.com/events?campaign=growth-weekly-20990108','{}',now()+interval '2 days',now()-interval '2 hours'),
 ('default','2099-01-01','event','test-event','Event requiring review','Event requiring review.','https://lakegenevabrief.com/events/abc','{}',now()+interval '2 days',now()-interval '15 minutes');
set role service_role;
do $$
declare claim jsonb; payload jsonb; attempt uuid; token uuid; delivery_summary jsonb;
begin
 if public.brief_facebook_claim() is not null then raise exception 'Global disabled policy permitted claim'; end if;
 if public.brief_facebook_verify_worker(repeat('0',64)) or not public.brief_facebook_verify_worker(encode(extensions.digest(convert_to(repeat('a',64),'UTF8'),'sha256'),'hex')) then raise exception 'Worker secret check failed'; end if;
 if has_function_privilege('anon','public.brief_facebook_payload(uuid,uuid)','execute') or has_table_privilege('authenticated','public.brief_facebook_channels','select') then raise exception 'Public credential surface'; end if;
 update public.brief_facebook_policy set enabled=true where id;
 claim:=public.brief_facebook_claim();
 if claim is null then raise exception 'Fresh eligible campaign not claimed'; end if;
 attempt:=(claim->>'attempt_id')::uuid;token:=(claim->>'claim_token')::uuid;
 if (select d.dedupe_key from public.brief_facebook_attempts a join public.brief_growth_campaigns d on d.id=a.campaign_id where a.id=attempt)<>'test-fresh' then raise exception 'Backlog or event draft selected'; end if;
 if public.brief_facebook_claim() is not null then raise exception 'Duplicate or concurrent account claim'; end if;
 if public.brief_facebook_payload(attempt,gen_random_uuid()) is not null then raise exception 'Invalid claim token exposed payload'; end if;
 payload:=public.brief_facebook_payload(attempt,token);
 if payload->>'pageId'<>'123' or payload->>'pageToken'<>'mock-only-not-a-real-credential' then raise exception 'Wrong approved Page payload'; end if;
 update public.brief_facebook_policy set enabled=false where id;
 if public.brief_facebook_payload(attempt,token) is not null then raise exception 'Immediate kill switch not enforced'; end if;
 update public.brief_facebook_policy set enabled=true where id;
 if not public.brief_facebook_finish(attempt,token,'accepted','provider_accepted','123_456') then raise exception 'Receipt not persisted'; end if;
 if public.brief_facebook_finish(attempt,token,'accepted','provider_accepted','123_456') then raise exception 'Duplicate receipt mutation'; end if;
 if (select status from public.brief_growth_campaigns where dedupe_key='test-fresh')<>'delivered' then raise exception 'Campaign not marked delivered'; end if;
 if public.brief_facebook_claim() is not null then raise exception 'Backlog or reviewed event claimed'; end if;
 delivery_summary:=public.brief_facebook_status();
 if (delivery_summary->>'accepted_7d')::int<>1 or position('mock-only' in delivery_summary::text)>0 then raise exception 'Incorrect status or credential leak'; end if;
end $$;
-- A lost worker is reconciled into uncertain; no retry and account pauses.
insert into public.brief_facebook_attempts(campaign_id,city_id,page_id,vault_secret_id,started_at,status)
select id,'default','123','11111111-1111-4111-8111-111111111111',now()-interval '20 minutes','sending'
from public.brief_growth_campaigns where dedupe_key='test-backlog';
update public.brief_growth_campaigns set status='delivery_pending' where dedupe_key='test-backlog';
do $$
begin
 perform public.brief_facebook_claim();
 if not exists(select 1 from public.brief_facebook_attempts where result_code='worker_claim_expired' and status='uncertain') or
 not exists(select 1 from public.brief_facebook_channels where city_id='default' and paused_at is not null) then raise exception 'Lost claim not held or account not paused'; end if;
 if (public.brief_facebook_status()->>'uncertain')::int<>1 then raise exception 'Uncertain delivery missing from admin status'; end if;
 if public.brief_facebook_claim() is not null then raise exception 'Paused account retried'; end if;
end $$;
reset role;
\echo 'PASS: social delivery defaults off, private Vault-shaped payload, no backlog/event auto-send, atomic claim, pause, receipt and uncertain-outcome reconciliation'
