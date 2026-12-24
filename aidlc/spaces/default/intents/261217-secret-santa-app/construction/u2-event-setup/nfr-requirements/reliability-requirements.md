# Reliability Requirements: U2 Event setup

Inputs: `inception/requirements-analysis/requirements.md` (NFR7, NFR8, NFR12, NFR13), team practices (Deployment, Testing Posture), `construction/u2-event-setup/functional-design/` (BR2.3, BR4.1, BR5.1) and U1's reliability design (write-ahead log with full sync, one transaction per request, `SANTA_BACKUP_DIR`, the backup command and its `santa-YYYYMMDD-HHMMSS` names).

## Requirements

| ID | Requirement | Measure |
|----|-------------|---------|
| NFR7.1 | Every accepted U2 change is in the database file before its answer is sent | Test: save, stop, start, read |
| NFR7.2 | Deleting a question with its answers, stopping taking part with the entry removal, and deleting the event each run in one transaction: a fault part-way leaves the old state | Tests: a fault injected after the first delete in each leaves every record in place |
| NFR7.3 | Deleting the event clears records in the order matches, answers, guests, link secrets and removed markers, questions, event, so no step leaves a record pointing at a removed one | Test: the order is followed with reference checks on |
| NFR7.4 | Backup copy removal runs only after the delete transaction commits, the store is compacted and the write-ahead log is checkpointed and truncated (security NFR8.1), and still runs when compaction or the checkpoint failed; a file that cannot be removed never undoes the delete and is listed on the leftover-backups page and in the error log (Q3). Only files named by U1's backup command (`santa-YYYYMMDD-HHMMSS` plus the store's ending) are removed. This narrows U1 reliability-design's "deletes every file in `SANTA_BACKUP_DIR`" so other files the owner keeps there are never removed; U2's NFR Design updates that line | Test: a locked or read-only copy leaves the event deleted and its name listed; a file named `notes.txt` in the folder is left in place |
| NFR7.5 | A missing or empty backup folder is not an error: nothing is listed | Test |
| NFR8.2 | After the event is deleted, a new event can be created at once and no old link resolves | Test |
| NFR12.1 | U2 is built test-first; the full suite passes with at least 80% line coverage before the merge into `master` | Done-check command |
| NFR12.2 | Pure logic (name ordering, question validation, unanswered-required calculation, the take-part status) lives apart from request and page code and is tested directly | Code layout; unit tests |
| NFR13.1 | U2 adds no tool, package or service | Code review; `package.json` keeps no dependencies |

## Graceful degradation

With scripts off, S2 shows its notice and still lets the organizer delete the event through plain forms (BR6.2, W6). A failed background save says "Not saved: something went wrong. Try again." and keeps what was typed (BR6.3); no automatic retry.
