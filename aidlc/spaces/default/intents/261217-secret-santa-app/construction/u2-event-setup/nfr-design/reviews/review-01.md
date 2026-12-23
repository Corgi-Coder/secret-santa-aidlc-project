## Review
### Verdict
**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-22
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u2-event-setup/nfr-design/reliability-design.md > Delete event sequence (referenced by security-design.md > Erasure) | The retry of compaction and truncating checkpoint runs only "when the database holds no event". If step 2 or 3 failed (file locked) and the owner then creates a new event in the still-running app, the next start skips the retry. The deleted guests' data then stays in free pages and the write-ahead log, and the requirement says the retry happens at the next start. | Run steps 2 and 3 at every start before listening, whatever the database holds (the cost is small), or keep a persisted "erasure pending" marker. Update logical-components.md "start-up compaction when no event exists" to match. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u2-event-setup/nfr-design/security-design.md > Authorization (organizerRoute) | The `organizerRoute` wrapper is said to wrap every handler in the transaction. Delete event needs VACUUM and the checkpoint outside any transaction, and GET pages need no write lock. Taken literally, the wrapper breaks the delete sequence. | State that the wrapper opens the transaction only for change handlers, and that Delete event runs its own transaction followed by the non-transactional steps. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u2-event-setup/nfr-design/reliability-design.md > Delete event sequence step 3 | `PRAGMA wal_checkpoint(TRUNCATE)` does not throw when it is blocked. It returns a row whose busy column is 1. "If step 3 fails" would never be detected by catching errors, and a silent partial erasure would follow. | Say that step 3 checks the returned busy flag (and that the log is not fully checkpointed) and treats busy=1 as a failure. Add a test for it. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u2-event-setup/nfr-design/security-design.md > The leftover-backups page | The in-memory slot gives no limit on how long the token stays valid. It is cleared on the next event creation or restart only, so the file names stay reachable by anyone holding the URL for the whole session. | Optionally add an expiry (for example one hour) or clear on first successful view. Record the choice if it is kept as is. | New |

### Validation Tool Results

No validation tools are listed for this stage. Checked by reading: NFR1.1 to NFR11.4 in security-requirements.md all map to a design section. The SQLite VACUUM and WAL ordering is correct. VACUUM runs outside a transaction on one connection, and TRUNCATE empties the -wal file. The Sec-Fetch-Site rule and the Origin: null reasoning match U1's security design. The use of `/deleted/` with U1's no-store, no-referrer path list and log redaction is consistent.

### Summary
The security design is sound and mostly implementable. It follows U1's design, and its erasure order is correct for SQLite in WAL mode. One real gap stands: the erasure retry is skipped if a new event exists at the next start, which breaks the erasure requirement in that case. There are also a wrapper contradiction with the delete sequence and a missing busy-flag check on the checkpoint. Fix the Major item and clarify the minors for a READY on the next pass.
