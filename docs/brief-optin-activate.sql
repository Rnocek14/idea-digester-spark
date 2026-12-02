-- Explicit production cutover, only after approved staging checks,
-- replacement frontend, real designated-address confirmation, and admin import audit.
-- Disables old public INSERT bypass. Admin browser imports are deliberately
-- blocked too until moved to a consent-aware authenticated service path.
-- Do not run this just to fix an unavailable preview.
begin;
do $$
begin
 if not exists(select 1 from public.brief_signup_policy where id) then raise exception 'Prepare opt-in schema first'; end if;
 if not exists(select 1 from public.city_config where id='default' and site_domain='lakegenevabrief.com' and status='active') then raise exception 'Verify pilot identity'; end if;
 revoke insert on public.subscribers from public,anon,authenticated;
 if has_table_privilege('anon','public.subscribers','insert') or has_table_privilege('authenticated','public.subscribers','insert') then raise exception 'Legacy subscriber insert still reachable'; end if;
 update public.brief_signup_policy set requests_enabled=true where id;
 perform cron.schedule('brief-signup-cleanup-v1','17 3 * * *','select public.brief_signup_cleanup();');
end $$;
commit;
