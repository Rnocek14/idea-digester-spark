# Lake Geneva restaurant source recovery — 2026-12-02

## Verified source audit
The database reported DNS failures for all 16 active pilot restaurant source rows on December 2. The stored URLs were not evidence of current restaurant websites. These current first-party pages were independently located and inspected:

| Stored source name | Original URL(s) | Reviewed source URL |
|---|---|---|
| Baker House | bakerhousewi.com / www.bakerhousewi.com | https://bakerhouse1885.com/restaurant/ |
| Barrique Bistro & Wine Bar | www.barriquebistro.com | https://barriquewinebar.com/ |
| Flat Iron Tap | flatironpub.com / www.flatironpub.com | https://www.flatirontaplg.com/ |
| Geneva ChopHouse | www.genevachophouse.com | https://www.grandgeneva.com/restaurants/geneva-chophouse |
| Lake Geneva Pie Company | lakegenevapie.com | https://lgpie.com/ |
| Mars Resort | themarsresort.com | https://mars-resort.com/ |
| Oakfire | www.oakfirewi.com | https://www.oakfire.pizza/visit |
| Popeyes Lake Geneva | www.popeyeslakegeneva.com | https://www.popeyeslkg.com/ |
| Simple Cafe | www.simplelakeliving.com | https://www.simplelakegeneva.com/ |
| Tuscan Tavern & Grill | www.tuscantavernlakegeneva.com | https://tuscanlg.com/ |

Two Sprecher's rows should be retired rather than relabeled as a different business. Replacement at 111 Center St was reported in May 2021 (https://lakegenevanews.net/news/local/former-sprechers-re-opens-as-lake-city-social/article_bee3599c-1afb-580b-ad6f-c34b70358188.html); Lake City Social's own website is https://lakecitysociallg.com/. Its source must be a separate reviewed record, not an overwrite of the old identity. 531 Lake Geneva and Riva Lake Geneva remain unresolved: do not infer a current operator from an old domain. Verify ownership, location and access terms before activation. Duplicate source rows require exact-ID review; never merge restaurant or content history automatically.

## Runtime recovery
The deployed restaurant worker is behind git and has not reliably recorded attempts or successes. The patch gates the direct worker and daily coordinator with the existing admin/service-role authorization; selects active pilot-only sources by last successful refresh and attempt cooldown; bounds work to one source per scheduled call; claims the unique job; preserves source type; requires usable extraction; records failure and completion distinctly; requires complete source snippets for imported deals; does not overwrite human-reviewed deals, mark them freshly confirmed, or infer that an unobserved deal ended. The scheduled coordinator checks actual results, not only HTTP 200.

## Release gate
This commit does NOT change the live sources, restaurant records, published content, or cron schedule. The existing daily and Thursday cron calls do not supply enough throughput for one-source batches. Before backend activation: verify the admin/service-role call with a no-write probe; review the remaining older queue/processor and dining sync callers for authorization and consistency; agree on a bounded hourly schedule with suitable network timeouts; verify one actual corrected source in a controlled test and inspect its extraction and source timestamps. Explicitly verify that destination pages and extraction evidence refer to the correct local business (especially multi-location businesses). An external browser's successful fetch does not establish that the Edge runtime can reach it. Do not bulk activate URL corrections before this gate. No new source or offer is published from this audit.

## Source-checking dashboard
Source Health includes a protected, read-only recovery panel. The candidate registry is fixed; no user-controlled target URL, external-host redirects, scraping workarounds, AI calls or writes are allowed. A response reports transport status and approximate business/location text matches, not source approval. Rechecked publicly on Dec 2: eight candidate pages returned relevant text; Mars presented a verification challenge and Tuscan could not be opened. These two remain candidates, not verified replacements. Cron history says its SQL dispatch succeeded but does not establish HTTP or worker success. The referenced service-role setting was unavailable in the inspected session; verify the scheduler's actual authenticated response before modifying schedules. Three stored offers use manual_verified; protect that real status as human-reviewed. All ten existing pilot deals lack confirmation within the last 14 days. No production data was changed.
