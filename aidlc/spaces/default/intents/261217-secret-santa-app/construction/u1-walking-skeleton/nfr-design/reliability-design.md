# Reliability Design: U1 Walking skeleton

Inputs: `nfr-requirements/reliability-requirements.md` (NFR7, NFR12, NFR13), `nfr-requirements/tech-stack-decisions.md`, team practices (Deployment), `nfr-design-questions.md` (Q1-Q3).

## Durability and all-or-nothing changes (NFR7.1, NFR7.2)

- The store opens the file with `journal_mode=WAL`, `synchronous=FULL` and `foreign_keys=ON`, and creates the tables if missing.
- `Store.inTransaction(fn)` runs `BEGIN IMMEDIATE`, calls `fn`, then `COMMIT`. `fn` must be synchronous: it may not await anything, so no other request can run inside an open transaction; if `fn` returns a promise, `inTransaction` rolls back and throws; any thrown error runs `ROLLBACK` and is passed on. The response is sent only after `COMMIT` returns, so an accepted change is on disk.
- Faults are not retried (contract: no automatic retries); the person presses again, which is safe (BR3.5, BR4.3).

## Start-up checks (NFR7.3, NFR7.4)

Settings come from environment variables, checked in this order, each failure printing one line naming the setting and exiting with code 1:

| Setting | Default | Check |
|---------|---------|-------|
| `SANTA_BASE_URL` | none (required) | absolute http/https address with a host; trailing `/` removed (BR2.4) |
| `SANTA_HOST` | `127.0.0.1` | an address the computer has |
| `SANTA_PORT` | `8080` | 1-65535 and free |
| `SANTA_DB_PATH` | `data/santa.db` | folder exists or can be made; file opens |
| `SANTA_LOG_PATH` | `data/errors.log` | can be appended to |
| `SANTA_HOST_PORT` | `8081` | a free port different from `SANTA_PORT`; host-only listener (infrastructure-specification.md) |
| `SANTA_BACKUP_DIR` | `data/backups` | folder exists or can be made; read by both the backup command and U2's delete-event through one shared settings module |

## Backups (NFR7.6, Q1, Q2)

- **Command.** `node src/backup.js` opens the database and uses SQLite's online backup (in `node:sqlite`) to write `<SANTA_BACKUP_DIR>/santa-YYYYMMDD-HHMMSS.db`. The online backup reads through the write-ahead log, so the copy holds every committed change, and it is safe while the app runs. If the installed Node.js has no backup function, the command uses SQLite's `VACUUM INTO '<file>'` instead, which also writes one consistent copy from a read transaction. It prints the file name, or a plain error and exit code 1.
- **Check.** After writing, the command opens the copy and runs `PRAGMA integrity_check`; anything but `ok` deletes the copy and fails.
- **Release step.** Before each restart: run the backup command, then tag the commit (team practice).
- **Restore.** Stop the app, copy the chosen backup over `SANTA_DB_PATH`, delete any `-wal` and `-shm` files beside it, start, health check.
- **Deletion (Q2).** U2's delete-event action, after its transaction commits, deletes every file in `SANTA_BACKUP_DIR`; the C-04 delete confirmation names this. A file that cannot be deleted is logged (without its contents) and listed on the result page so the owner can remove it.

## Crashes (Q3)

Uncaught errors are logged (observability-design.md) and the process exits with code 1. The owner restarts by hand and runs the health check: open the event page from a device that is not the host. No restart loop.

## Testability (NFR12)

- **NFR12.1.** `npm` is not used; the test command is `node --test` with built-in coverage, test files excluded, failing below 80% lines.
- **NFR12.2.** `logic/` holds pure functions; `computeMatches(ids, random)` takes a function returning a number in [0, 1) built from secure bytes in the app and from a fixed sequence in tests.
- **NFR12.3.** A test helper starts the server on port 0 with a fresh temporary database and log file and returns its address; each test file cleans up its folder.

## Availability (NFR7.5, NFR13.1)

Guests reach the app through the route chosen in Infrastructure Design, which must also cost nothing.
