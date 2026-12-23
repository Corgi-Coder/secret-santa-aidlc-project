# Reliability Design: U2 Event setup

Inputs: `construction/u2-event-setup/nfr-requirements/reliability-requirements.md` (NFR7.1-NFR13.1) and `security-requirements.md` (NFR8.1), `functional-design/` (BR2.3, BR4.1, BR5.1, W6), U1's reliability design (write-ahead log, full sync, `inTransaction` with `BEGIN IMMEDIATE`, foreign keys on, `SANTA_BACKUP_DIR`, backup names `santa-YYYYMMDD-HHMMSS.db`).

## Transactions (NFR7.1, NFR7.2)

Every U2 change runs inside U1's `store.inTransaction(fn)` with a synchronous `fn`: the drawn check, the rule checks and the writes happen under one write lock. A thrown error rolls everything back and the shell answers `failed`. The multi-record changes:

- **Delete a question**: delete its answers, then the question. The other questions keep their positions; new ones use the highest position plus one, so the store's unique `(event, position)` rule always holds.
- **Stop taking part after joining**: U1's `guests.removeGuest` (answers, guest, secret turned into a removed marker) plus the stored choice No.
- **Organizer-mode join**: U1's join plus `isOrganizer` and choice Yes.

## Delete event sequence (NFR7.3, NFR7.4, NFR7.5, NFR8.1, NFR8.2)

```
1  inTransaction: drawn status ignored (delete is allowed after the draw)
     delete match rows; answer rows; guest rows; link_secret rows (all kinds);
     question rows; the event row
2  VACUUM                                   (outside any transaction)
3  PRAGMA wal_checkpoint(TRUNCATE)          (empties the -wal file)
4  remove backup copies in SANTA_BACKUP_DIR whose names match
     ^santa-\d{8}-\d{6}\.db$  — each removal tried separately
5  redirect: S1, or /deleted/{token} when any copy remained
```

- The order in step 1 follows the store's foreign keys (match and answer refer to guest and question; guest and question refer to event), which are switched on, so a wrong order would fail loudly in tests.
- **Failure detection.** `VACUUM` throws on failure. `wal_checkpoint(TRUNCATE)` does not throw when blocked: it returns one row `(busy, log, checkpointed)`, so `compact()` treats `busy ≠ 0`, or `log ≠ checkpointed`, as a failure, the same as a throw.
- If step 2 or 3 fails (for example the file is locked by another program), the delete is still done, one error-log line names the step, and step 4 still runs.
- **Retry at every start.** The server runs steps 2 and 3 at every start, before it listens, whether or not an event exists. This needs no stored flag and also covers a crash between steps 1 and 3, or a failed compaction followed by a new event: free pages that still hold deleted rows are rewritten away even when a new event's rows now share the file. On a party-sized database this takes well under a second. A start-up compaction failure is logged and does not stop the start; the next start tries again.
- **Defence in depth.** The store also sets `PRAGMA secure_delete = ON` when it opens, so SQLite overwrites deleted content with zeros in the pages it rewrites. Older log frames written before the delete can still hold the old content until the checkpoint truncates the `-wal` file, which is why step 3 stays required.
- Step 4 lists the folder once; a missing folder is "nothing to remove". A file that cannot be removed is logged by name and listed. Files with other names (the owner's notes, a hand-made copy) are never touched. **This replaces U1 reliability-design's "deletes every file in `SANTA_BACKUP_DIR`"** with the narrower pattern; Code Generation follows this line.
- Two delete posts at once: the second waits for the lock, then its secret no longer resolves, so it gets S7a (NFR10.2).

## Graceful degradation

- Scripts off: S2 shows a `<noscript>` notice; Delete event is a link to the plain confirmation page with a real form, so erasure always works.
- A failed background save: the script shows "Not saved: something went wrong. Try again." beside the field and keeps the typed text; no automatic retry (contract rule).
- A save refused as `drawn`: the script reloads the page, which shows the locked view.

## Tests (NFR12.1, NFR12.2)

Test-first, in `test/u2/`. Pure logic (`orderNames`, question validation, `unansweredRequired` over plain data, take-part status) is tested directly. Request tests start the app on a temporary database and backup folder. Fault injection uses a block function wrapper that throws after the first write. The erasure test seeds known strings and searches the raw bytes of the database, `-wal` and `-shm` files after delete. Further tests: `compact()` given a store stub whose checkpoint returns `busy = 1` reports a failure and the delete still finishes with one log line; a start-up with deleted rows left in free pages (a compaction failure forced, then a new event created) leaves none of the old strings after the next start; the leftover-backups token answers before 24 hours and gives S7a after, with the clock passed in.
