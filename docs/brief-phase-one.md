# Brief: phase one — editorial foundation

## Product invariants
- Keep the Right Now / Latest / Later structure and Lake Geneva's existing visual identity, masthead, Shore Path and Community Desk.
- Future editions share technology, not a compulsory Lake Geneva aesthetic or Lake Geneva-specific locality rules.
- No fabricated stories, votes, contributors or claims of complete safety coverage.

## Production audit, December 1, 2026
- 186 automatically published items created in seven days; 119 pending.
- Five active email subscribers. Daily newsletter last recorded sent August 16; 53 editions ready, and the recent ready editions have auto-send disabled. Weekend last sent November 26.
- Ten of 27 active source rows recorded a successful fetch in seven days; 16 restaurant rows have no recorded successful fetch. Determine whether those rows use a separate business-story workflow before treating them as ingestion failures.
- PIER 290, Visit Lake Geneva Events and Walworth County Community News have sustained zero-item warnings. A successful fetch with zero new items isn't necessarily an outage; verify source output, parser and dedupe independently.
- Recent tier-1 items include out-of-area parking/bus/news headlines. Event dates also disagree with explicit dates in titles. Fix upstream locality and date validation as well as public rendering.
- Latest GitHub test workflow failed at setup-node because the repository now contains bun.lock rather than package-lock.json. It also refers to the previous SPA build and typecheck paths; adapt to TanStack Start.
- Public page extraction returned loading states, while database records exist. A real hydrated-browser smoke test is required; do not infer missing data from crawler output.

## This change
Shared Right Now listing state and cautious wording; error/loading/retry handling; temporary Lake Geneva-specific editorial safeguards; event date and geography filtering; Central-time calendar dates and correct current-weekend/midweek buckets; preserve original layouts and existing pages. Tests cover pure editorial decisions. These frontend safeguards are NOT a substitute for fixing ingestion, verifying actual source coverage, and validating newsletter drafts.

## Next gate: publication health
1. Restore green typecheck/build/edge tests and mobile browser smoke checks.
2. Inspect deployed ingest-news and sync-rss vs repo, identify false locality attribution, and fix it at ingestion. Validate against representative legitimate local and out-of-area articles. Do not mass-delete historical records.
3. Validate actual event source output against dates, venues and cancellations. Dedupe by verified venue/date/time, not title alone.
4. Check daily brief, local history and community blocks after hydration. Distinguish empty, failed, and stale states.
5. Validate newest daily newsletter editorial content, current opted-in audience and preview/test delivery before enabling future-only sends. Do not send the backlog.
6. Instrument repeat readers and subscriber conversion. Confirm the working weekly cadence while daily delivery remains paused.
7. Once reliable, improve the existing Community Desk and trial one clearly labeled, genuinely local participation feature. Expand only after sustained engagement and viable operations.

## Release gate
Review the patch, run tests, preview desktop and mobile, and confirm no production schema changes or outbound sends occurred. Do not publish until checks are understood.

## Phase 2: ingestion findings
- Among 59 tier-1 auto-published news rows created in the most recent seven-day sample, 16 matched a conservative outside-city headline screen without a core local place in the title. This is a screening count, not a reviewed error rate.
- Both webhook ingestion and RSS decisions were implicated. The webhook trusted the source default and caller-provided tier. RSS could derive locality from AI summaries and publisher defaults. The DB trigger checks combined title/summary/content and is not sufficient to prevent this.
- The Lake Geneva-specific shared guard now requires actual headline or original excerpt evidence, keeps outside headlines at tier 0, distinguishes county and core-area content, and records the locality reason. The other-edition path remains legacy and must be validated separately before expanding. It may hold legitimate ambiguous stories for review; no historical content has been deleted or reclassified.

## Daily edition resilience and release gates
- A saved edition now renders independently of the live-feed result. A title-based edition or truthful loading/unavailable/empty state replaces a disappearing block. The city-scoped query and source-headline label do not represent generated text as a personal message from Gina.
- The generation helper tries a configured backup on HTTP errors (including 403 credit exhaustion), timeout, malformed JSON or empty content; if neither provider works, it emits a factual source-headline edition. A failed forced retry preserves a valid AI edition. DB fetch failures do not create a quiet-news edition.
- Operational release gate: migrate both daily generation schedules to the approved private editorial credential before deploying the authentication change. Verify authorized execution and rejection of unauthorized requests. No production credentials or schedules changed in this branch.
- Expansion blocker: production daily_briefs primary key is brief_date alone, not (city_id, brief_date). Do not launch another city edition until city-scoped uniqueness and all writer conflict targets are migrated and tested.

## Calendar accuracy pass
Production sample confirms organizer-date conflicts and duplicate listings. Both Visit Lake Geneva Thanksgiving records had 11/26/2026 in their original source descriptions but were scheduled for 12/03; the original public event pages also say November 26. PIER 290 listed multiple variants of the same December 4 music performance. Root cause: RSS date parsing previously gave any weekday mention precedence over explicit dates. The shared date helper now prioritizes explicit title and date-range source evidence; recurring dates require an explicit recurring phrase. The calendar suppresses conflicting source dates, and date/title/credible-venue deduplication retains different dates, known time slots and acts. No historical production records were changed. A cross-day duplicate without source date evidence still requires source review; the heuristic deliberately does not guess. The remaining ingestion paths and event detail routes need separate audit.

## Reader participation pilot
- The Community Desk now queries the current city and distinguishes errors from empty sections. Removed aggregate counts that could imply actual audience participation when the existing 25 Local Love notes and three Community Voices were editor-seeded.
- A lightweight Know the Lake question rotates daily from eight curated questions grounded in existing guide pages. Answer and explanation are immediate, links invite deeper discovery, and an optional browser-local answer persists for the day. The initial bank repeats every eight days; expand the editorial bank before a wider launch. No fabricated rankings, server votes, tracking identifiers or required account. Photo guessing and public polls are intentionally deferred until image rights and a secure moderated response design are established.
- The Events page has simple Today / This weekend / Next 7 days filters and a direct event-submission link. Existing routes, palette and editorial hierarchy remain intact.

## Audience and newsletter reliability
- Five active subscribers, newest September 26; all are legacy pilot records with NULL city UUID. Newsletter generation was running in draft-only mode. The newsletter date uniqueness constraint is global; a weekend and daily edition cannot share a date. The pilot now protects existing editions rather than overwriting them.
- Central delivery path validates date, consent, body, unsubscribe links, admin authorization and kill switches. The existing weekly audience is not silently enrolled in daily delivery; daily is paused unless the setting is explicitly enabled and a recipient has the daily opt-in tag. Use the same sender for manual, daily and weekend delivery. A conditional status claim prevents duplicate concurrent delivery attempts; a failed or uncertain attempt is retained for review. This is a conservative pilot mechanism, not a scalable per-recipient ledger. Provider acceptance is not confirmed inbox delivery. No backlog or live email was sent.
- Signup shares one form across the home page and guides, normalizes email, preserves referral attribution and avoids revealing a subscriber's status or silently reactivating unsubscribed records. Direct public inserts remain a legacy limitation; implement confirmed opt-in, abuse controls and restricted signup permissions before scaling paid acquisition. The new signups are for the weekly edition. No other city is allowed to subscribe/send until audience mapping is implemented.
- Both generation jobs now require authorized credentials. Coordinate scheduled job credentials before deployment; no production schedules changed. The existing daily generation endpoint's release gate still applies.

- Audience health dashboard now uses actual subscriber counts and recorded edition statuses, Central Time returning-browser metrics, completed-read and question participation signals. It labels the 1,000-event sampling limit, unknown values and read failures. Browser IDs are not people, and the old human-versus-bot claims have been removed. Story-event logging excludes known automated browsers and nonproduction hosts and stores referrer origin only. Historical data and old email tracking endpoints still need a separate privacy and abuse review.

- The existing weekly Friday edition is reserved on the old single-date schema. Tests exercise unauthorized sends, stale content, kill switch, consent rechecks, daily opt-in, atomic claim loss, provider rejection and result persistence failure using mock email only. Both generation functions are added to the edge bundle validation. No real recipients contacted.

## Production release candidate
The September 15, 2026 deployment workflow failed at the Management API with HTTP 401 despite a configured repository secret; Lovable confirms the production project is still on the pre-improvement commit. Do not assume a git merge publishes the backend. New scoped release SQL in docs/brief-release-prepare.sql replaces the daily brief primary key and newsletter date uniqueness with city/type-aware keys, creates a random scheduler credential in Vault and exposes a service-only security-invoker digest verifier. No rows are removed. Both newsletter types can now coexist on Friday. All three generators accept only verified scoped scheduler auth (or their existing authorized admin/service paths) and a no-write auth probe. A scheduled request is always preview-only and cannot force or send. docs/brief-release-activate.sql rewires the four existing cron jobs after deployment; docs/brief-release-verify.sql checks constraints, privileges and schedule commands without exposing secrets. The existing auto-deploy workflow must not replay historical SQL automatically while the release is coordinated. Actual production deployment, DB verification and email-provider test remain release gates.

- Rehearsed the schema change and Vault verifier inside a rolled-back production transaction: valid digest accepted, invalid digest rejected, anon/authenticated cannot execute, service role can execute. Verified rollback retained 148 daily briefs and 358 newsletter rows and did not leave a credential or schema change. The exact deployment procedure is in docs/brief-release-runbook.md.
