## Review

### Verdict
**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-18
**Iteration:** 2
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Blocking | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u1-walking-skeleton/nfr-design/security-design.md > Forms and input (NFR9) > Origin check, together with Access by link secret > Secret pages (NFR2.3) | The origin check requires every POST to carry an `Origin` (or `Referer`) matching the base address. Every `/o/` and `/p/` response sends `Referrer-Policy: no-referrer`. Under that policy, browsers send `Origin: null` on form POSTs (per the Fetch standard) and send no `Referer`. So the organizer's and guests' own forms on their secret pages (answers, draw, edit) would be refused as `not-found` in real browsers. Request tests that set a proper `Origin` header would still pass, so the break would only show on a real device. The design also does not say what happens when both headers are missing. | Redesign the origin check so it works with no-referrer pages. For example, accept `Origin: null` only for POSTs to `/o/` and `/p/` paths that carry a valid secret, or add a `Sec-Fetch-Site: same-origin` allowance, or give each form a per-page hidden token. State the rule for a missing `Origin` and `Referer`. Add a skeleton check that posts from a real browser on a secret page. | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u1-walking-skeleton/nfr-design/reliability-design.md > Backups; security-design.md > Data at rest and in transit | `data/santa.db` (names, emails, answers, matches), `data/errors.log` and `backups/*.db` are plain files in the project folder. The repository's `.gitignore` does not exclude them, and the team pushes `master` to GitHub. A routine `git add` could publish personal data and the draw, and would undo the delete-event and NFR8 promises. | Add a requirement that `data/` and `backups/` are git-ignored (or default them to a folder outside the repository), and that Code Generation adds the `.gitignore` entries and a test or check for them. | Resolved (reviewer) |
| R-03 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u1-walking-skeleton/nfr-design/scalability-design.md > One after another; reliability-design.md > Durability | The claim that transactions never interleave rests on `Store.inTransaction(fn)` running a synchronous `fn`. The design does not say `fn` must be synchronous. An `await` inside `fn` on the single connection would let a second request start `BEGIN IMMEDIATE` inside the first and fail. | State that `fn` is synchronous and that an async `fn` is rejected. Add a test. | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u1-walking-skeleton/nfr-design/performance-design.md > Page weight (NFR6.3); security-design.md > Headers on every response | Static serving only says files come from `public/` with fixed types. It does not say the two files are served from a fixed allow-list, so a path like `/../` or `/site.css/..` is not ruled out. Cache rules for non-secret pages (S1, S3) are also unstated, so a cached S3 could show a pre-draw state. | Serve only `/site.css` and `/site.js` from a fixed map, with everything else going to `notFound()`. Add a traversal test. Set `Cache-Control: no-cache` on the other pages. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u1-walking-skeleton/nfr-design/security-design.md > Forms and input (NFR9) | The body limit is 64 KB, but no read timeout is given. Once the guest route exposes the app beyond localhost, one slow connection can hold the single-process server. | Set Node server header, request and idle timeouts (for example 10 to 30 s) and list them in the start-up settings or the design. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u1-walking-skeleton/nfr-design/reliability-design.md > Backups | `node src/backup.js` and U2's delete-event both use a `backups/` path, and the backup command does not say whether it reads `SANTA_DB_PATH` or where `backups/` sits (the working directory or beside the database). A mismatch would make delete leave backups behind. The `node:sqlite` backup function is not yet confirmed (acknowledged as Code Generation work). | Define one `backups/` location derived from a shared setting and have both programs use it. Record a fallback if the backup function is unavailable on the installed Node version, such as `VACUUM INTO`. | Resolved (reviewer) |
| R-07 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u1-walking-skeleton/nfr-design/memory.md > 2026-12-18T00:58:00Z entry | The stage diary still says "Origin check on POSTs instead of CSRF tokens", which no longer matches the revised design. | None blocking. Optionally let the stage diary record the changed decision. | New |

> R-01 Reviewer note: security-design.md "Cross-site posts" now relies on the secret in the address for /o/ and /p/ posts, and applies the Sec-Fetch-Site and Origin check only to POST /events and POST /e/{eventId}/join. Origin: null on a /p/ post is a named test case.

> R-02 Reviewer note: "Data at rest" puts the database, log and backups under data/ and git-ignores data/, *.db, *.db-wal, *.db-shm and *.log. A test checks .gitignore, and the logical-components.md layout matches.

> R-03 Reviewer note: reliability-design.md requires inTransaction fn to be synchronous, and a promise-returning fn rolls back and throws.

> R-04 Reviewer note: Static files come from a fixed map of /site.css and /site.js. Every HTML response sends no-store, and performance-design.md agrees (max-age only on the two static files).

> R-05 Reviewer note: Slow-connection limits are stated: 5 s headers, 10 s request, 5 s keep-alive, at most 50 connections.

> R-06 Reviewer note: SANTA_BACKUP_DIR is in the settings table, read through one shared settings module by backup.js and U2 delete-event. A VACUUM INTO fallback is described.

### Summary
All six iteration-1 findings are fixed, and the fixes are consistent across the security, reliability, performance and logical-components artifacts. The header-based check on the two secret-less posts is sound. I found nothing that would stop a developer from building this Unit correctly and safely.
