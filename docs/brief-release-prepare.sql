-- Scoped release preparation. Run once in a transaction BEFORE deploying
-- the new generators. Do not replay the old consolidated migrations.
-- No old editions are deleted; no mail or edge functions are invoked.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

-- Existing Lake Geneva data uses city_id='default'. Both tables already
-- reference city_config. No foreign keys reference daily_briefs.brief_date.
alter table public.daily_briefs alter column city_id set not null;
do $$
begin
  if exists(select 1 from pg_constraint where conrelid='public.daily_briefs'::regclass and conname='daily_briefs_pkey' and pg_get_constraintdef(oid)='PRIMARY KEY (brief_date)') then
    alter table public.daily_briefs drop constraint daily_briefs_pkey;
    alter table public.daily_briefs add constraint daily_briefs_pkey primary key(city_id,brief_date);
  end if;
end $$;

alter table public.newsletters alter column newsletter_type set default 'daily';
alter table public.newsletters alter column newsletter_type set not null;
do $$
begin
  if not exists(select 1 from pg_constraint where conrelid='public.newsletters'::regclass and conname='newsletters_city_type_date_key') then
    alter table public.newsletters add constraint newsletters_city_type_date_key unique(city_id,newsletter_type,edition_date);
  end if;
end $$;
alter table public.newsletters drop constraint if exists newsletters_edition_date_key;

-- Keep the raw scheduler credential entirely in Vault, never in git or
-- workflow logs. The service-only verifier accepts its digest, not plaintext.
do $$
begin
  if not exists(select 1 from vault.secrets where name='brief_scheduler_v1') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32),'hex'),'brief_scheduler_v1','Restricted to scheduled Brief generation');
  end if;
end $$;
create or replace function public.verify_brief_schedule_secret(candidate_sha256 text)
returns boolean
language sql stable security invoker
set search_path = ''
as $$
  select coalesce(candidate_sha256 ~ '^[a-f0-9]{64}$' and exists(
    select 1 from vault.decrypted_secrets
    where name='brief_scheduler_v1'
      and encode(extensions.digest(convert_to(decrypted_secret,'UTF8'),'sha256'),'hex')=candidate_sha256
  ),false)
$$;
revoke all on function public.verify_brief_schedule_secret(text) from public, anon, authenticated;
grant execute on function public.verify_brief_schedule_secret(text) to service_role;
notify pgrst,'reload schema';
commit;
