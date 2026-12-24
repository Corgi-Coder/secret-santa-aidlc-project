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
| R-01 | Major | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u2-event-setup/nfr-requirements/security-requirements.md > NFR8.1 (and tech-stack-decisions.md > TS3 "VACUUM after the event is deleted") | U1 opens the store with `journal_mode=WAL` (U1 reliability-design.md). In WAL mode the deleted rows and the `VACUUM` rewrite are first written to the `-wal` file, and the old pages stay readable there until a checkpoint truncates it. NFR8.1 claims "no guest data in the database file" and checks only "a raw read of the database file", so the requirement can pass while names and emails remain in the `-wal` file beside it. The requirement is also silent on when `VACUUM` runs: it cannot run inside the delete transaction, so it needs a stated order after the commit, and a failure of it needs a stated outcome. | Say that after the delete commits the app runs a full WAL checkpoint (truncate) as well as the compaction, and that the check reads the database file and its `-wal` file (and `-shm`). Name the order (commit, then compact and checkpoint, then backup removal), and what happens if compaction fails (the event stays deleted, one error-log line, no personal data). Update the NFR6.2 timing test to include these steps. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u2-event-setup/nfr-requirements/security-requirements.md > NFR8.1 check | The test looks only for "test names or emails". Answers, expectations, question wording and link secrets are also deleted data. | Widen the test to seed and search for an answer, the expectations text and a personal secret as well. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u2-event-setup/nfr-requirements/security-requirements.md > intro and NFR2.3 | The intro says the cross-site post check, CSP headers and 64 KB limit are "carried forward" from U1, but U1's security-requirements.md has no cross-site rule (and the contract summary has none), and U2 lists no requirement that the new pages (S8, the delete confirmation, `/deleted`) send the U1 CSP and `nosniff` headers or that the 64 KB limit covers JSON saves. | Either add requirements that U2's new pages and JSON saves meet U1's CSP, `nosniff` and 64 KB rules, or state that these are covered by U1's tests on every page. Reword NFR2.3 as U2's own requirement instead of "U1's rule extended". | New |
| R-04 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u2-event-setup/nfr-requirements/security-requirements.md > NFR3.1 / `/deleted` page | `/deleted` has no secret, so anyone who can reach the app can open it, and it prints file names read from the file system. NFR3.1's list of escaped pages omits it, and no requirement says who may see the names. The names match `santa-YYYYMMDD-HHMMSS`, so the leak is small. | Add `/deleted` to the NFR3.1 escaping test, and record that only pattern-matching names are ever shown (or that the page is shown only once, right after the delete). | New |
| R-05 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u2-event-setup/nfr-requirements/security-requirements.md > NFR8.1 vs U1 reliability-design.md "Deletion (Q2)" | U1 says delete-event removes every file in `SANTA_BACKUP_DIR`. U2 removes only files matching the `santa-*` pattern (BR5.1). A backup the owner renamed would survive a deleted event, with no note anywhere. | Note this narrowing as a deliberate choice and ask that the delete confirmation text or runbook say the owner must remove renamed copies by hand. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u2-event-setup/nfr-requirements/security-requirements.md > NFR9.1 | U1 counts limits in code points after trimming; U2's NFR9.1 does not repeat this, so 200 versus 2,000 could be tested in UTF-16 units. | Add "counted as Unicode code points after trimming" to NFR9.1. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|------|--------|----------------|
| Manual traceability check (traceability.json vs the NFR IDs found in the NFR files) | NFR1-NFR13 all map to defined IDs | Coverage is complete; NFR4.1, NFR5.1 and NFR6.x sit in performance-requirements.md. |

### Summary
The targets are measurable and fit U2's functional design (BR1.2-BR6.3) and the unchanged stack, with no new tool and $0 cost. The one real gap is NFR8.1: with WAL on, compaction alone does not remove deleted personal data from disk, and the test would not notice. Fix that, and the remaining items are small wording and coverage points.
