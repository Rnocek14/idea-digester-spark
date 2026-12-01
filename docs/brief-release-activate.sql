-- Run AFTER the generator code is deployed and its credential-only probes
-- are verified. Replaces commands only; retains the existing schedule and
-- active flag. Scheduled newsletters generate previews; no scheduled sends
-- until a reviewed future edition and explicit delivery activation.
begin;
set local lock_timeout='5s';
do $$
declare j record; target text; n int:=0;
begin
  if (select count(*) from vault.secrets where name='brief_scheduler_v1')<>1 then
    raise exception 'Brief scheduler credential missing or ambiguous';
  end if;
  for j in select jobid,jobname from cron.job where jobname in
    ('generate-daily-brief','generate-daily-brief-morning','autopilot-newsletter-daily','weekly-weekend-guide')
  loop
    target:=case j.jobname when 'autopilot-newsletter-daily' then 'autopilot-newsletter'
      when 'weekly-weekend-guide' then 'autopilot-weekend-newsletter'
      else 'generate-daily-brief' end;
    perform cron.alter_job(j.jobid,command=>format(
      'select net.http_post(url:=%L,headers:=jsonb_build_object(''Content-Type'',''application/json'',''X-Brief-Schedule-Secret'',(select decrypted_secret from vault.decrypted_secrets where name=''brief_scheduler_v1'')),body:=''{"sendNow":false,"force":false}''::jsonb,timeout_milliseconds:=30000) as request_id;',
      'https://mzumvkrpnxhkvhdyzgqa.supabase.co/functions/v1/'||target
    ));
    n:=n+1;
  end loop;
  if n<>4 then raise exception 'Expected four existing Brief jobs, found %',n; end if;
end $$;
commit;
