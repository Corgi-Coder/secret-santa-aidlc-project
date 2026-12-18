# NFR Design Questions: U1 Walking skeleton

Inputs: `construction/u1-walking-skeleton/nfr-requirements/` (all six files), `construction/u1-walking-skeleton/functional-design/functional-spec.md`, `inception/contract-design/contract-summary.md`, `inception/domain-design/components.md` and team practices (Deployment: back up before each restart, health check, rollback).

Settled already and carried forward (no question): Node.js built-ins only; one SQLite file in write-ahead-log mode, one immediate-lock transaction per change; escaping helper and strict content security policy; listening on `127.0.0.1` unless set otherwise; error log without personal data; NFR7.6 says a backup must hold every accepted change and old backups must be removable when the event is deleted.

## Q1. [Architect] How should the event data be backed up before each restart?

A. A small backup command in the app (for example `node src/backup.js`) that writes a complete, consistent copy of the database to a dated file in a `backups` folder, safe to run while the app is running (Recommended)
B. Stop the app, then copy the data folder by hand
C. The app makes a backup by itself every time it starts
X. Other (please specify)

[Answer]: A

## Q2. [Architect] What happens to backups when the event is deleted after the party?

Backups hold names, emails and answers, so keeping them would undo the deletion (NFR8).

A. Deleting the event also deletes every file in the `backups` folder, and the page says so (Recommended)
B. Backups stay; the owner deletes the folder by hand, with a reminder on the delete page
C. Keep only the last 5 backups at any time, and delete them with the event
X. Other (please specify)

[Answer]: A

## Q3. [Architect] What should happen if the app stops unexpectedly while guests are using it?

A. Nothing automatic: the error is in the log, the owner starts it again by hand and does the usual health check (Recommended)
B. A small start script restarts the app by itself after a crash, up to 3 times in a row
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- **Backup (Q1):** a backup command writes a complete, consistent copy of the database (including changes still in the write-ahead log) to a dated file in a `backups` folder; it is safe to run while the app is running and is the backup step before every restart.
- **Old backups (Q2):** deleting the event (built in U2) also deletes every file in the `backups` folder, and the delete confirmation says so.
- **Crashes (Q3):** nothing automatic; any uncaught error is logged and the app stops; the owner starts it again by hand and does the health check.
- **Design carried forward:** one request handled at a time per transaction with a 5-second lock wait; a request-origin check on every form post; pages built through one escaping helper; logical layout kept as pure logic (draw, validation), building blocks (Event, Guests, Draw, Access), pages and the server shell.

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
