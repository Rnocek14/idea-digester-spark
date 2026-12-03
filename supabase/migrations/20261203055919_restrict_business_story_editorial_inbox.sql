-- Public stories are served through a narrow read endpoint.
alter table public.business_stories enable row level security;
drop policy if exists "Admins can delete business stories" on public.business_stories;
drop policy if exists "Authenticated can insert business stories" on public.business_stories;
drop policy if exists "Authenticated can read all business stories" on public.business_stories;
drop policy if exists "Public can read published business stories" on public.business_stories;
drop policy if exists "Submitters and admins can update business stories" on public.business_stories;
create policy "Editorial admins read business stories" on public.business_stories for select to authenticated using (public.has_role((select auth.uid()), 'admin'::public.app_role));
create policy "Editorial admins insert business stories" on public.business_stories for insert to authenticated with check (public.has_role((select auth.uid()), 'admin'::public.app_role));
create policy "Editorial admins update business stories" on public.business_stories for update to authenticated using (public.has_role((select auth.uid()), 'admin'::public.app_role)) with check (public.has_role((select auth.uid()), 'admin'::public.app_role));
create policy "Editorial admins delete business stories" on public.business_stories for delete to authenticated using (public.has_role((select auth.uid()), 'admin'::public.app_role));
revoke all privileges on table public.business_stories from anon, public;
grant select, insert, update, delete on table public.business_stories to authenticated, service_role;
