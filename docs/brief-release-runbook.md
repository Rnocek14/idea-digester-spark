# Lake Geneva Brief production release

## Preconditions
- All checks green at the exact candidate commit. Inspect browser screenshots and mobile interactions; the CI layout audit is not visual design approval.
- The September 15 full deploy failed with HTTP 401. Confirm management credentials before using that legacy workflow. Do not rerun it merely to release these changes.
- Existing weekly subscribers must not be silently enrolled in daily emails. No historical newsletter is to be sent.

## Scoped rollout
1. Record current function versions, schedule state and row counts. Confirm all four scheduler jobs exist; use the current source for any rollback.
2. Run docs/brief-release-prepare.sql in a transaction. Verify the edition constraints, service-only verifier permissions and acceptance/rejection of a correct/incorrect digest. Existing subscribers retain their legacy audience mapping.
3. Deploy only the changed production edge functions and their local imports (send-newsletter, generate-daily-brief, autopilot-newsletter, autopilot-weekend-newsletter, ingest-news, sync-rss). Retain verify_jwt settings and existing environment secrets. Do not invoke production email delivery.
4. For all three generators verify no-auth POST with {"auth_probe":true} returns 401 and the matching vault-backed request returns 200 with the expected scope. No production AI calls, writes, or emails in these probes. Do not expose the Vault credential in SQL output or logs.
5. Run docs/brief-release-activate.sql, then docs/brief-release-verify.sql. Verify all four jobs remain active, use the restricted Vault credential, and are preview-only for newsletter generation. This deliberately changes the weekly schedule to draft-only during release validation.
6. Verify frontend branch, merge only the verified candidate, confirm Lovable actually synced its exact commit, and publish the frontend. Verify live pages and interactions. A GitHub merge or preview URL alone is not a publication receipt.
7. Review a newly generated current weekend edition. Before any delivery activation, verify the provider/sender and unsubscribe flow with a designated test recipient, not the subscriber list. Confirm the intended weekly cadence and restore a deliberate, reviewed send mechanism. Daily remains opt-in and paused.

## Remaining scale gates
Confirmed opt-in with abuse controls and a restricted public insertion path, explicit city-level subscriber mapping, per-recipient delivery ledger, image rights for community photo games, expanded question bank, and real readership evidence. Do not launch other city editions merely because the edition constraints are now scoped.

## Rollback
Keep the schema and scheduler verifier in place if the frontend needs rollback. Restore affected edge handlers only as a coordinated group with their compatible scheduler commands; do not restore old unauthenticated public writers without explicit review. If uncertain, pause the affected cron jobs and retain editions for review. Never reset an attempted send to ready automatically.
