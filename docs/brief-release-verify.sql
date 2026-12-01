-- Read-only release checks; never display decrypted_secret.
select conrelid::regclass::text as table_name,conname,pg_get_constraintdef(oid) as definition
from pg_constraint where (conrelid='public.daily_briefs'::regclass and contype='p')
or (conrelid='public.newsletters'::regclass and contype='u');
select has_function_privilege('anon','public.verify_brief_schedule_secret(text)','execute') as anon_can_verify,
has_function_privilege('authenticated','public.verify_brief_schedule_secret(text)','execute') as authenticated_can_verify,
has_function_privilege('service_role','public.verify_brief_schedule_secret(text)','execute') as service_can_verify;
select jobname,schedule,active,position('vault.decrypted_secrets' in command)>0 as uses_vault,
position('X-Brief-Schedule-Secret' in command)>0 as scoped_credential,
position('"sendNow":false' in command)>0 as preview_only
from cron.job where jobname in ('generate-daily-brief','generate-daily-brief-morning','autopilot-newsletter-daily','weekly-weekend-guide')
order by jobname;
