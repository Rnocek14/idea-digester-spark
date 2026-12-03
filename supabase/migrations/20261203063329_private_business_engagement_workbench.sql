create table public.business_engagements (
 lead_id uuid primary key references public.advertiser_leads(id) on delete restrict,
 service text not null check (service in ('website','marketing','both')),
 stage text not null default 'qualifying' check (stage in ('qualifying','proposal','agreed','production','review','delivered','cancelled')),
 goal text not null default '' check (char_length(goal)<=1500),
 scope text not null default '' check (char_length(scope)<=4000),
 setup_fee_cents integer check (setup_fee_cents between 0 and 100000000),
 monthly_fee_cents integer check (monthly_fee_cents between 0 and 100000000),
 agreement_reference text not null default '' check (char_length(agreement_reference)<=1000),
 build_brief text not null default '' check (char_length(build_brief)<=4000),
 preview_reference text not null default '' check (char_length(preview_reference)<=1000),
 qa_summary text not null default '' check (char_length(qa_summary)<=2000),
 client_approval_reference text not null default '' check (char_length(client_approval_reference)<=1000),
 delivery_reference text not null default '' check (char_length(delivery_reference)<=1000),
 next_action text not null default '' check (char_length(next_action)<=1000),
 next_due_date date,
 revision integer not null default 1 check (revision>0),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.business_engagements enable row level security;
revoke all on public.business_engagements from public,anon,authenticated;
grant select,insert,update on public.business_engagements to authenticated,service_role;
create policy "Admins read engagements" on public.business_engagements for select to authenticated using (public.has_role((select auth.uid()),'admin'::public.app_role));
create policy "Admins create engagements" on public.business_engagements for insert to authenticated with check (public.has_role((select auth.uid()),'admin'::public.app_role));
create policy "Admins update engagements" on public.business_engagements for update to authenticated using (public.has_role((select auth.uid()),'admin'::public.app_role)) with check (public.has_role((select auth.uid()),'admin'::public.app_role));
create function public.guard_business_engagement() returns trigger language plpgsql security invoker set search_path=pg_catalog,public as $$
begin
 if tg_op='INSERT' then
  if new.stage<>'qualifying' then raise exception 'Engagement must start in qualification' using errcode='23514'; end if;
  new.revision:=1;new.created_at:=now();
 else
  if new.lead_id is distinct from old.lead_id or new.created_at is distinct from old.created_at then raise exception 'Engagement identity is immutable' using errcode='23514'; end if;
  if new.stage<>old.stage and not (
   (old.stage='qualifying' and new.stage='proposal') or
   (old.stage='proposal' and new.stage in ('qualifying','agreed')) or
   (old.stage='agreed' and new.stage='production') or
   (old.stage='production' and new.stage='review') or
   (old.stage='review' and new.stage in ('production','delivered')) or
   (old.stage not in ('delivered','cancelled') and new.stage='cancelled')
  ) then raise exception 'Invalid engagement transition' using errcode='23514'; end if;
  if old.stage in ('agreed','production','review','delivered','cancelled') and
   row(new.service,new.goal,new.scope,new.setup_fee_cents,new.monthly_fee_cents,new.agreement_reference) is distinct from
   row(old.service,old.goal,old.scope,old.setup_fee_cents,old.monthly_fee_cents,old.agreement_reference)
   then raise exception 'Agreed or closed terms cannot be changed' using errcode='23514'; end if;
  if old.stage in ('delivered','cancelled') and row(new.build_brief,new.preview_reference,new.qa_summary,new.client_approval_reference,new.delivery_reference) is distinct from row(old.build_brief,old.preview_reference,old.qa_summary,old.client_approval_reference,old.delivery_reference) then raise exception 'Closed delivery evidence cannot change' using errcode='23514'; end if;
  if old.stage='review' and new.stage='review' and row(new.build_brief,new.preview_reference,new.qa_summary) is distinct from row(old.build_brief,old.preview_reference,old.qa_summary) then raise exception 'Return to production before changing reviewed work' using errcode='23514'; end if;
  if old.stage='review' and new.stage='delivered' and row(new.build_brief,new.preview_reference,new.qa_summary) is distinct from row(old.build_brief,old.preview_reference,old.qa_summary) then raise exception 'Deliver only the reviewed version' using errcode='23514'; end if;
  if old.stage='review' and new.stage='production' then new.client_approval_reference:='';new.delivery_reference:='';new.qa_summary:=''; end if;
  new.revision:=old.revision+1;
 end if;
 if new.stage in ('proposal','agreed','production','review','delivered') and (length(trim(new.goal))<8 or length(trim(new.scope))<15 or new.setup_fee_cents is null or new.monthly_fee_cents is null) then raise exception 'Goal, scope and explicit quote required' using errcode='23514'; end if;
 if new.stage in ('agreed','production','review','delivered') and length(trim(new.agreement_reference))<8 then raise exception 'Record written agreement evidence' using errcode='23514'; end if;
 if new.stage in ('production','review','delivered') and length(trim(new.build_brief))<15 then raise exception 'Production brief required' using errcode='23514'; end if;
 if new.stage in ('review','delivered') and (length(trim(new.preview_reference))<8 or length(trim(new.qa_summary))<15) then raise exception 'Reviewed preview and QA evidence required' using errcode='23514'; end if;
 if new.stage='delivered' and (length(trim(new.client_approval_reference))<8 or length(trim(new.delivery_reference))<8) then raise exception 'Client approval and delivery evidence required' using errcode='23514'; end if;
 if new.stage not in ('review','delivered') then new.client_approval_reference:='';new.delivery_reference:=''; end if;
 new.updated_at:=now();
 return new;
end;
$$;
revoke execute on function public.guard_business_engagement() from public,anon,authenticated;
create trigger guard_business_engagement before insert or update on public.business_engagements for each row execute function public.guard_business_engagement();