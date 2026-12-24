## Review
### Verdict
**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-22
**Iteration:** 2
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u2-event-setup/nfr-design/reliability-design.md > Delete event sequence (referenced by security-design.md > Erasure) | The retry of compaction and truncating checkpoint runs only "when the database holds no event". If step 2 or 3 failed (file locked) and the owner then creates a new event in the still-running app, the next start skips the retry. The deleted guests' data then stays in free pages and the write-ahead log, and the requirement says the retry happens at the next start. | Run steps 2 and 3 at every start before listening, whatever the database holds (the cost is small), or keep a persisted "erasure pending" marker. Update logical-components.md "start-up compaction when no event exists" to match. | Resolved (reviewer) |
| R-02 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u2-event-setup/nfr-design/security-design.md > Authorization (organizerRoute) | The `organizerRoute` wrapper is said to wrap every handler in the transaction. Delete event needs VACUUM and the checkpoint outside any transaction, and GET pages need no write lock. Taken literally, the wrapper breaks the delete sequence. | State that the wrapper opens the transaction only for change handlers, and that Delete event runs its own transaction followed by the non-transactional steps. | Resolved (reviewer) |
| R-03 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u2-event-setup/nfr-design/reliability-design.md > Delete event sequence step 3 | `PRAGMA wal_checkpoint(TRUNCATE)` does not throw when it is blocked. It returns a row whose busy column is 1. "If step 3 fails" would never be detected by catching errors, and a silent partial erasure would follow. | Say that step 3 checks the returned busy flag (and that the log is not fully checkpointed) and treats busy=1 as a failure. Add a test for it. | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u2-event-setup/nfr-design/security-design.md > The leftover-backups page | The in-memory slot gives no limit on how long the token stays valid. It is cleared on the next event creation or restart only, so the file names stay reachable by anyone holding the URL for the whole session. | Optionally add an expiry (for example one hour) or clear on first successful view. Record the choice if it is kept as is. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u2-event-setup/nfr-design/reliability-design.md > Tests | The Tests section does not name tests for the new behaviour: the busy-checkpoint failure path, the start-up compaction (including after a new event exists), or the 24-hour token expiry. Only the post-delete byte search is described. | Add these three cases to the Tests list (a fake or forced busy result for compact(), a start-up run over a database holding deleted free pages plus a new event, and an expiry check with an injected clock). | New |
| R-06 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u2-event-setup/nfr-design/reliability-design.md > Defence in depth | The text says secure_delete zeroes content "in the log frames it writes". Frames written before a delete still hold the old page images until the truncating checkpoint, so secure_delete is only a partial control, as the following sentence admits. | Reword so that secure_delete is described as zeroing pages at delete time, and that old log frames are removed only by the checkpoint. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u2-event-setup/nfr-design/logical-components.md > Server shell row | The leftover-backups slot is listed without its 24-hour expiry, and traceability.json lists no entry for it beyond NFR2.6 as "makeToken slot, constant-time compare". The expiry lives only in security-design.md. | Mention the 24-hour expiry (checked at lookup time, clock passed in for tests) in the Server shell row and the NFR2.6 target. | New |

> R-01 Reviewer note: reliability-design.md "Retry at every start" now runs compaction and the truncating checkpoint at every start before listening, whatever the database holds. logical-components.md (Server shell row) matches.

> R-02 Reviewer note: security-design.md Authorization now says organizerRoute does not open the transaction; each handler calls store.inTransaction, so the delete handler can run VACUUM and the checkpoint afterwards.

> R-03 Reviewer note: reliability-design.md "Failure detection" treats busy not equal to 0, or log not equal to checkpointed, as a failure, the same as a throw. logical-components.md Store row agrees.

> R-04 Reviewer note: The leftover-backups token now expires 24 hours after the delete, or on the next event creation or restart.

### Summary
All four iteration-1 findings are fixed, and the fixes hold together. Running compaction at every start closes the erasure gap. The checkpoint busy flag is checked, and organizerRoute no longer conflicts with VACUUM. The new secure_delete line and the every-start compaction add no design flaw. Only three Minor items remain (missing test cases for the new paths, an overstated secure_delete claim, and the expiry missing from the component table). None of them blocks implementation.
