# Brief Network — automation architecture, first implementation
The local design and Right Now / Latest / Later remain untouched. The growth dashboard is a pilot operator console, not a manual task list intended for every city.

## Implemented in this branch
- A central durable city/date planner with an explicit per-market opt-in, canonical domain check, local-time window, batch cap (50 per scheduled run), one daily event and one weekly calendar invitation maximum, durable dedupe, independent market failure handling, and expiry.
- Event drafts require an existing safe, published, nonsponsored local row with an original HTTPS source and recorded organizer date or explicit editorial review. Drafts include the source and public link; no AI copy cost or third-party photos. A text-only graphic specification is stored; image rendering is not implemented.
- Admin-only status and plan-due endpoint; no provider calls, enable-city endpoint, billing, outreach or publish actions. The dashboard shows real queue metrics, recent exceptions and review links, not imaginary audience numbers.
- Separate, opt-in activation SQL registers one 15-minute scheduler. It is NOT applied by this branch. New cities are disabled by default. At 50 due markets per 15 minutes, theoretical capacity is 200 plans/hour (before runtime and window constraints). One thousand cities in one timezone would take at least five hours for a daily pass. Benchmark database load and job duration before increasing limits.

## Release gate
Run the disposable PostgreSQL schema/integration test and existing CI. Review and apply the scoped prepare SQL only with database authorization. Deploy the admin API; verify role checks and read-only status. Explicitly activate only Lake Geneva and observe planner jobs. Review resulting source/date quality. No live posts, email or ad spend in this phase. Existing post_queue/social scheduler is separate and not automatically fixed. Do not merge a failing conversion test.

## Next stages
1. Confirmed opt-in: city-scoped subscription schema, proof of email ownership, suppression and rate-limit controls, designated-recipient delivery test. Preserve existing unsubscribes. Migrate legacy UUID audience mapping before a second city.
2. Delivery worker: city/channel account registry, verified account ownership and scopes; immutable approved payload; atomic claim, attempt ledger, provider receipt, timeout-to-uncertain reconciliation, per-account caps, global pause; reject old or mismatched source data. Meta/X authorization and platform costs must be verified before enabling. Instagram needs approved media; never mark simulated as sent.
3. Template renderer: city palette and typography, owned/licensed imagery, static export and alt text; reuse text-only templates, generate video selectively. Per-market cost ceilings and content rights.
4. Partner portal: verified organizations can submit events, claim listings and voluntarily receive share kits; no purchased contacts or bulk unsolicited messages. Partner attribution and genuine community contributions.
5. Revenue: measured inventory, clearly labeled sponsorship, self-serve checkout, fulfillment, reporting and renewals. No unsupported reach projections. Require paid inventory and unsubscribe verification before scaling.
6. City factory: provision city identity/theme, authorized sources, guides, public domain, audience mapping and channel connections; shadow run and audit. No launch while cross-city data isolation, source coverage, or economics are unverified.
7. Network console: aggregated daily metrics, budget and SLA alerts, owner review of exceptions, pause/quarantine, regional teams where necessary. Evaluate the pilot against actual confirmed acquisition and retention, not draft volume.
