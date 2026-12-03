# Community traditions

The Lake Geneva edition uses existing public, city-scoped content and private intake. No new database table or public write permission is added.

- Weekend planner: same validated event index, date filters and existing saved plans. Unknown times remain unknown.
- Favorites: personal, device-local directory bookmarks, not votes or popularity rankings. Approved Local Love notes retain their actual source/byline.
- Local passport: self-marked experiences, no location tracking, prizes or leaderboard. The existing Shore Path passport remains separate.
- Photo of the day: four dated, credited images. Then & Now shows Yerkes circa 1900 and September 22, 2023 (Wickanninish, CC BY-SA 4.0, https://commons.wikimedia.org/wiki/File:Yerkes_Observatory,_Williams_Bay,_WI.jpg). These are different viewpoints, not a live view. Photo suggestions are private tips, not uploads; verify permissions before adding images.
- Neighborhood board: only explicitly published neighbor_notes with valid notice slugs in the last 14 days, scoped to the city. The Lake Geneva pilot form creates a private tip with a recognized notice type. Reader Feedback > Neighborhood notices is the admin review workflow. Editors separately compose and confirm public text, never automatically copy private details. Withdrawals switch the published post to draft. The 14-day limit is a public-board visibility rule, not deletion or automatic database unpublishing. Other cities' intake is disabled for notices until the submission endpoint assigns city IDs reliably.
- The review and inbox update are two separate operations. If the second fails, the UI reports that the notice is already public. Inspect the record before retrying. A production admin publication/withdrawal test is still required before considering the workflow verified.

No invented notices, test public posts or real submissions have been created. CI uses intercepted requests for submission tests. Images require actual render verification and the photo library needs more rights-cleared images.
