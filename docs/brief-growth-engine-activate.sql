-- Optional, explicit pilot activation AFTER schema, API and frontend verification.
-- This job prepares review-only drafts. It does not publish or send messages.
begin;
do $$
begin
  if not exists(select 1 from public.brief_growth_markets g join public.city_config c on c.id=g.city_id
    where g.city_id='default' and g.approved_host='lakegenevabrief.com' and c.site_domain=g.approved_host and c.status='active') then
    raise exception 'Review pilot identity before activation';
  end if;
  update public.brief_growth_markets set enabled=true,next_run_at=now(),updated_at=now() where city_id='default';
  perform cron.schedule('brief-growth-planner-v1','*/15 * * * *','select public.brief_growth_plan(50,now());');
end $$;
commit;
