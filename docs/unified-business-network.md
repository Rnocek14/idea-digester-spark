# The Brief network: resident-first, business-supported

Decision record, December 2026. Reconciles the original local market analysis, Comprehensive Strategy Blueprint, Pilot Design, Local Business Monetization Strategy, Unified Multi-City Media & SaaS Network Strategy, and Unified Autonomous Marketing Engine Design. This is the operating direction, not a claim of current traction or nationwide delivery.

## One network, three interfaces

1. Residents: free, accurate, useful local information and a community worth sharing. Keep the navigation, daily brief, local search, events, photos, voices and local traditions primary. Use verified facts, rights-cleared creative and transparent attribution.
2. Business owners: one For Businesses entry point; three independent paths: free editorial consideration, clearly labeled ads, scoped website/marketing inquiries. An editorial feature is never contingent on paying, responding to sales outreach, or sharing a link. No guaranteed coverage.
3. Operator: one business identity (directory profile, independently verified location/domain, stable business ID), a private editorial inbox, a commercial relationship pipeline, and separate campaign and fulfillment work queues. Do not duplicate the directory into the agency; a business can have several leads, stories, locations and engagements. Do not expose private owner submissions to sales automation or transfer reader lists across products without appropriate consent. No health/financial inference for ad targeting.

## Proposed operational flow

Discover businesses from authorized sources -> dedupe and verify identity -> offer editorial participation when appropriate -> publish reviewed stories and sharing kit -> owner can opt into commercial inquiry -> qualify goals and readiness -> audit public website with permission as needed -> build private tailored proposal/demo -> explicit agreement and payment -> provision isolated client workspace -> approved deployment/marketing -> report actual results, renewal and support. No automated unsolicited messages in the pilot; use owner-initiated inquiries and deliberately reviewed contact. No automatic domain, DNS, billing, production changes, or posts to client accounts.

## Productize fulfillment, not the sales pitch

Website offer: start with one proven vertical and a defined site size, design quality, mobile/accessibility, verified business copy, contact conversion, SEO basics, ownership, hosting and support terms. Use a shared template and components plus brand-specific design and authorized assets. AI/Higgsfield can produce reviewed creative; not every client needs video. Build in a private preview; no fictional testimonials, reviews, menu items or licenses. Require QA and client approval before publishing. Track setup hours, build/API costs, maintenance, churn and gross contribution. Marketing offer: narrow monthly deliverables, content calendar, approval, scheduling through authorized platform integrations, reporting, opt-out and scope boundaries. Separate paid ad budget and service fee. Treat bundled work as one contract for revenue accounting; don't double-count it as ads and agency revenue.

## Network delivery

Central campaign desk with owner type (external or house), creative, approved public destination, explicit geography and enabled slots, start/end, budget/house allocation, frequency limits, pause control, and per-city rendered impressions/clicks. All eligible live editions only after source health and audience verification. Reserve a capped amount of unused inventory for clearly labeled relevant publisher ads; no editorial ranking changes. Avoid reader profile sharing. Keep campaign activity, revenue and product sales distinct. Existing sponsorship and payment tools need a separate authorization, city isolation, inventory and accounting audit before national or automated paid delivery.

## Pilot gates (targets, not results)

- Trust: source success/freshness monitored, stale facts labeled, daily edition actually available, duplicate/error rate and correction turnaround measured. Restaurant ingestion remains unresolved.
- Audience: measure weekly returning readers and confirmed newsletter subscribers; aim for 30% 7-day return among measurable returning cohorts and track actual social referrals, not share-sheet completions as shares.
- Business participation: start with 20 carefully selected businesses, aim for 10 approved real features and 5 owner-confirmed shares; measure business requests, published-to-shared conversion and time spent.
- Monetization: test willingness to pay through 3-5 scoped paid client engagements and 3 local sponsor agreements, with actual revenue, delivery and positive contribution margin; no purchase requirement for stories.
- Repeatability: validate at least two adjacent editions with isolated data, permissions, sourcing, brand, publishing, onboarding and campaign eligibility. Require dependable local coverage and repeatable customer acquisition/fulfillment before larger launches.

## Implementation state

PR 17: tested approved-story feed, private intake, admin review UI and branded PNG sharing; deployment must be verified. PR 18 integrates that baseline and adds a city-aware business hub, local/regional/national advertising inquiries, website/marketing/combined service interest and a unified private lead filter. Existing advertiser_leads schema is reused with bounded human-readable notes, preserving the existing insert-only public path. These are interest records, not orders or contracts; notes are mutable and should become typed columns/relations before provisioning or automated workflows. No new database writes beyond a visitor voluntarily submitting their own inquiry; no schema change, agency fulfillment engine, auto audit, messaging, checkout, or active national campaigns in this patch. Current sponsor portal and advertising rates remain proposals and require reconciliation before sales launch. Next: controlled real editorial/admin round trip; review rights and source pipeline; validate one owner-approved website delivery; only then connect reusable preview/build/QA/approval steps to the commercial desk.
