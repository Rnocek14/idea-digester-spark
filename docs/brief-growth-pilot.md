# Lake Geneva Brief: first 1,000 subscribers

## Actual starting point (December 1, 2026)
Five active subscriber records, zero advertiser leads, one active sponsor record (not proof of paid revenue). Recent Facebook/Instagram queue entries were simulated; X recorded failures. Do not equate queue activity with an audience.

## Operating rhythm
Open the admin overview. Review today's stories and event dates, check reader submissions, copy one reviewed social draft, personally contact one local institution or business, and check the audience and newsletter data. The five tasks total 35 minutes. Thursday: prepare and review weekend email; no bulk delivery until a designated-recipient send and unsubscribe check pass.

## Growth experiments
- 0–100: invite existing local relationships to opt in voluntarily; ask businesses to share a useful guide or event link, not to buy editorial coverage. Approach the library, west-end chamber and museum as outlined in authority-outreach-kit.md. No mass outreach. Use distinct campaign codes per channel and partner.
- 100–300: rotate editorial guide content, authentic local photos with permission, Know the Lake, and useful weekend plans. Measure subscriber source, returning browser signals, and actual social account engagement. Expand the eight-question starter bank before a wider promotional push.
- 300–1,000: repeat channels that bring real subscribers, expand mutually useful distribution relationships, and trial clearly labeled local sponsorships only after reporting and delivery can be verified.

These are milestones, not predicted signup rates. No purchased lists, fake engagement or cross-product profiling.

## Business offer
Keep the existing $100 directory and proposed $400 newsletter rates as discussion points; newsletter inventory is not currently available for purchase. Do not promise audience size, open rates, paid placement before agreement, or editorial endorsement. Capture genuine inquiries and contacts in the existing advertiser_leads table. Record agreed deliverables and reporting before charging.

## Attribution and limitations
Dedicated campaign parameter is captured in sessionStorage, separate from referral reward code. First-touch within one tab, not a cross-device attribution system. Saved as source on new subscriber rows; existing rows unchanged. The desk is Lake Geneva pilot-specific. Checklist is browser-local. Social and email publication is not automated by this desk. Signup confirmation and anti-abuse, provider delivery test, and existing social integrations still require work. New advertising inquiries use an insert-only path and are reviewed in admin without a public email notification. Existing notify-on-lead endpoint needs independent access-control review; other callers were not changed.
