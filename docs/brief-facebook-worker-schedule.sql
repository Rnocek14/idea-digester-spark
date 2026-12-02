-- Install the pilot scheduler only after deployed worker authentication and
-- Vault access are verified. This script does NOT enable social publishing.
begin;
do $$
begin
 if exists(select 1 from public.brief_facebook_policy where id and enabled) then
   raise exception 'Pause delivery before installing or replacing the worker schedule';
 end if;
 if not exists(select 1 from vault.secrets where name='brief_facebook_worker_v1') then
   perform vault.create_secret(encode(extensions.gen_random_bytes(32),'hex'),'brief_facebook_worker_v1','Dedicated credential for Brief Facebook worker');
 end if;
 perform cron.schedule('brief-facebook-worker-v1','*/5 * * * *',
   'select net.http_post(url:=''https://mzumvkrpnxhkvhdyzgqa.supabase.co/functions/v1/brief-facebook-worker'',headers:=jsonb_build_object(''Content-Type'',''application/json'',''X-Brief-Facebook-Worker'',(select decrypted_secret from vault.decrypted_secrets where name=''brief_facebook_worker_v1'')),body:=''{}''::jsonb,timeout_milliseconds:=45000);');
end $$;
commit;
