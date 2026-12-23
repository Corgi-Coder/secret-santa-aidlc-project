# Logical Components: U2 Event setup

Inputs: `inception/domain-design/components.md` (five building blocks), `inception/contract-design/contract-summary.md` (C1, C2), `construction/u2-event-setup/nfr-requirements/`, `functional-design/functional-spec.md` and U1's logical components (server shell, Pages, blocks, pure logic, Store, Log, backup command). U2 adds no process, store or service; it extends U1's components.

## What U2 adds to each component

| Component | U2 additions | Failure domain |
|-----------|--------------|----------------|
| Server shell | `organizerRoute` wrapper (secret guard, cross-site check, JSON content-type check; each handler opens its own transaction); `/deleted/` added to the no-store, no-referrer paths; the leftover-backups slot `{ token, fileNames, createdAt }`, cleared after 24 hours, on restart or when an event is created; start-up compaction at every start, before listening | One request; the start-up step stops start with a plain message if the store cannot be opened, as U1 |
| Pages | S8; S2 sections (Who has joined, take part, expectations, questions, after the party); organizer-mode join form; delete confirmation page; leftover-backups page; JSON handlers for the saves | One request |
| Event block | `setGiftExpectations`, `addQuestion`, `updateQuestion`, `deleteQuestion`, `setTakingPart`, `deleteEvent`; the event-exists check in `createEvent` | One request |
| Guests block | `listNames`, `removeAnswersFor`, `organizerGuest`, `unansweredRequired` (moved from U3, functional design BR2.4), `clearAll`; `join` gains `asOrganizer` | One request |
| Draw block | `clearAll` | One request |
| Access block | `clearAll` (all secrets and removed markers) | One request |
| Pure logic | `orderNames(guests, collator)`; question and expectations limits in `validate`; `unansweredRequiredFrom(questions, answers)`; `takePartStatus(choice, joined, drawn)` | None |
| Store | `compact()` running `VACUUM` then `wal_checkpoint(TRUNCATE)` outside a transaction, treating a busy or incomplete checkpoint as a failure; `secure_delete` switched on at open | All data; a failure is logged and retried at the next start |
| Backup cleaner | New small module `src/backup-clean.js`: lists `SANTA_BACKUP_DIR`, removes names matching the backup command's pattern (shared from `backup.js`'s `backupFileName`), returns the names it could not remove | Files only; never undoes the delete |
| Page script | Autosave per field with one save in flight, question editor, C-04 dialogs, take-part radios | The organizer's own page; a failure shows "Not saved" |

## Isolation and shared resources

- The SQLite file stays the only shared resource; every U2 writer goes through `inTransaction`, and `compact` runs only after the delete transaction or at start-up.
- The backup folder is shared with U1's backup command; the cleaner and the command agree on one name pattern from one function.
- Pure logic takes plain data and the collator as arguments (NFR12.2).

## Layout (for Code Generation)

```
src/blocks/          event.js, guests.js, draw.js, access.js  (extended)
src/logic/           names.js (new), questions.js (new), validate.js (extended)
src/pages/           organizer.js (extended), event-exists.js, organizer-join.js,
                     delete-event.js, deleted.js (new); routes.js (extended)
src/backup-clean.js  backup copy removal (new)
src/store.js         compact() (extended)
public/site.js       organizer page behaviour (extended)
test/u2/             U2 tests
```
