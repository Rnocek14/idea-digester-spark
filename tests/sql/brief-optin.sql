-- Disposable PostgreSQL assertions.
\set ON_ERROR_STOP on
do $$
begin
 if has_table_privilege('anon','public.brief_signup_challenges','select') or
 has_function_privilege('authenticated','public.brief_signup_claim(text,text,text,text,text,text)','execute') or
 has_function_privilege('anon','public.brief_signup_confirm(text,text)','execute') or
 has_function_privilege('authenticated','public.brief_signup_status()','execute') then
 raise exception 'Private consent data exposed'; end if;
end $$;
set role service_role;
do $$
declare result jsonb; rid uuid; summary jsonb;
begin
 result:=public.brief_signup_claim('default','reader@example.test','campaign:library-partner',null,repeat('a',64),repeat('b',64));
 if result->>'outcome'<>'paused' then raise exception 'Signup must default to paused'; end if;
 update public.brief_signup_policy set requests_enabled=true,daily_max=3 where id;
 if public.brief_signup_claim('east','reader@example.test','direct',null,repeat('a',64),repeat('b',64))->>'outcome'<>'invalid' then raise exception 'Unmapped city accepted'; end if;
 if public.brief_signup_claim('default','unsubscribed@example.test','direct',null,repeat('a',64),repeat('b',64))->>'outcome'<>'suppressed' then raise exception 'Unsubscribed address reactivated'; end if;
 if public.brief_signup_claim('default','legacy@example.test','direct',null,repeat('a',64),repeat('b',64))->>'outcome'<>'suppressed' then raise exception 'Existing reader sent another request'; end if;
 result:=public.brief_signup_claim('default','reader@example.test','campaign:library-partner','referral-abc',repeat('a',64),repeat('b',64));
 if result->>'outcome'<>'reserved' then raise exception 'Valid request not reserved: %',result; end if;
 rid:=(result->>'request_id')::uuid;
 if exists(select 1 from public.subscribers where email='reader@example.test') then raise exception 'Request activated a subscriber'; end if;
 if public.brief_signup_claim('default','reader@example.test','direct',null,repeat('c',64),repeat('d',64))->>'outcome'<>'suppressed' then raise exception 'Address cooldown bypassed'; end if;
 if public.brief_signup_claim('default','another@example.test','direct',null,repeat('c',64),repeat('b',64))->>'outcome'<>'suppressed' then raise exception 'Bot challenge replayed'; end if;
 if public.brief_signup_confirm('east',repeat('a',64)) or public.brief_signup_confirm('default',repeat('0',64)) then raise exception 'Wrong-city or wrong-proof confirmation'; end if;
 if not public.brief_signup_finish(rid,'accepted','mock-provider-receipt') then raise exception 'Receipt not saved'; end if;
 if public.brief_signup_finish(rid,'failed',null) then raise exception 'Receipt overwritten'; end if;
 if not public.brief_signup_confirm('default',repeat('a',64)) then raise exception 'Valid proof not accepted'; end if;
 if public.brief_signup_confirm('default',repeat('a',64)) then raise exception 'Confirmation reused'; end if;
 if not exists(select 1 from public.subscribers where email='reader@example.test' and city_id is null and status='active' and source='campaign:library-partner' and referred_by_code='referral-abc') then raise exception 'Legacy audience or source incorrect'; end if;
 summary:=public.brief_signup_status();
 if (summary->>'confirmed_active')::integer<>1 or (summary->>'legacy_active')::integer<>1 or (summary->>'confirmed_7d')::integer<>1 or summary->'sources_7d'->0->>'source'<>'campaign:library-partner' then raise exception 'Consent metrics wrong: %',summary; end if;
 if position('reader@example.test' in summary::text)>0 then raise exception 'Aggregate contains PII'; end if;
 -- A failed provider send is not eligible for proof activation.
 result:=public.brief_signup_claim('default','failed@example.test','direct',null,repeat('c',64),repeat('d',64));
 rid:=(result->>'request_id')::uuid;
 if not public.brief_signup_finish(rid,'failed',null) or public.brief_signup_confirm('default',repeat('c',64)) then raise exception 'Failed delivery activated'; end if;
 result:=public.brief_signup_claim('default','race@example.test','direct',null,repeat('e',64),repeat('f',64));
 insert into public.subscribers(email,status) values('race@example.test','unsubscribed');
 if public.brief_signup_confirm('default',repeat('e',64)) then raise exception 'Later suppression overwritten'; end if;
 if public.brief_signup_claim('default','capped@example.test','direct',null,repeat('1',64),repeat('2',64))->>'outcome'<>'limited' then raise exception 'Global cap bypassed'; end if;
 update public.brief_signup_policy set daily_max=5 where id;
 result:=public.brief_signup_claim('default','expired@example.test','direct',null,repeat('3',64),repeat('4',64));
 update public.brief_signup_challenges set created_at=now()-interval '25 hours',expires_at=now()-interval '1 hour' where id=(result->>'request_id')::uuid;
 if public.brief_signup_confirm('default',repeat('3',64)) then raise exception 'Expired proof accepted'; end if;
 update public.brief_signup_challenges set created_at=now()-interval '8 days',expires_at=now()-interval '7 days' where id=(result->>'request_id')::uuid;
 if public.brief_signup_cleanup()<>1 then raise exception 'Expired request retention failed'; end if;
 update public.subscribers set status='unsubscribed' where email='reader@example.test';
 summary:=public.brief_signup_status();
 if (summary->>'confirmed_active')::integer<>0 or (summary->>'confirmed_7d')::integer<>1 then raise exception 'Unsubscribe not reflected in active audience'; end if;
 if not exists(select 1 from public.subscribers where email='Unsubscribed@example.test' and status='unsubscribed') then raise exception 'Legacy suppression changed'; end if;
end $$;
reset role;
\echo 'PASS: confirmed opt-in, consent receipts, suppression, cooldowns, caps, expiry, private metrics'
