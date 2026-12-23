# Code Summary: U2 Event setup

Built from the approved `code-generation-plan.md` (20 steps), test-first per the Testing Contract, on top of the U1 walking skeleton. Built-ins only (`node:` modules, `Intl.Collator`). No package, tool or service was added (NFR13.1), and no table, column, index or constraint was added or changed.

## Files created or modified

| Area | Files |
|------|-------|
| Project | `package.json` (script `test:u2` only; still no dependencies) |
| Shell and adapters | `src/server.js` (organizer guard, JSON bodies and answers, the leftover slot, `/deleted/` treated as secret-bearing, compaction before listening), `src/store.js` (`secure_delete`, `compact()`, `runCompaction`), `src/log.js` (`deleted` segment redacted; `notice(name, fields)` lines) |
| New adapter | `src/backup-clean.js` (removes backup copies, names the leftovers) |
| Building blocks | `src/blocks/event.js` (expectations, questions, take part, delete event, lock checks), `guests.js` (organizer join, names, answers per question, unanswered required, clear), `draw.js` and `access.js` (`clearAll`) |
| Pure logic | new `src/logic/names.js`, `src/logic/questions.js`; `src/logic/validate.js` (expectations and question limits) |
| Pages | `src/pages/organizer.js` (S2 sections), `routes.js`, `event-page.js` (form action and note), `entry.js` ("Needs an answer"), `render.js` (`plural`); new `event-exists.js` (S8), `organizer-join.js`, `organizer-saves.js` (JSON handlers), `delete-event.js`, `deleted.js` |
| Browser | `public/site.js` (organizer autosave, question editor, take-part and delete dialogs), `public/site.css` (question rows, save status with an icon, dialogs, one column under 480 px) |
| Tests | `test/u2/` (19 test files and `helpers.js`); `test/u1/create-event.test.js` second-event case (requirement changed by BR1.1) |

`README.md`, `.gitattributes`, `.gitignore` and the files under `docs/` are unchanged.

## How to run

- This Unit's tests: `node --test "test/u2/**/*.test.js"` (124 tests).
- The changed U1 test: `node --test "test/u1/create-event.test.js"`.
- Full suite with the coverage floor: `node --test --experimental-test-coverage --test-coverage-lines=80 --test-coverage-exclude="test/**" "test/**/*.test.js"`.

## Results

- U2: 124 tests, all pass.
- Full suite: 253 tests, all pass; line coverage 98.07% (floor 80%, unchanged). `test/u1/draw.test.js` was updated after the build: it asserted that S2 shows no guest names after the draw, but U2 FR2.3/BR3.1 show who has joined (names only) before and after the draw, so its requirement changed (team practice: change a test only when its requirement changed). The check that no pairing appears is kept. This is a second U1 test change beyond the plan's `create-event.test.js`.
- Coverage: 98% of lines in all files (floor 80%).

## Key implementation decisions

- Every `/o/{secret}/...` address added by U2 goes through one guard in the server shell. It checks the secret first, before any body is read. A change sent with `Sec-Fetch-Site` from another site is refused. JSON routes need `application/json`. Every refusal gets the same not-found answer, JSON for JSON routes and S7a otherwise.
- Each handler opens its own transaction and checks the secret again inside it, so a save that races a delete is safe.
- Deleting the event runs in one transaction in foreign-key order (matches, answers, guests, link secrets, questions, event). Compaction (`VACUUM` then `wal_checkpoint(TRUNCATE)`) runs after it, then the backup copies are removed. A compaction failure is logged and retried at the next start. A copy that cannot be removed is named on the `/deleted/{token}` page and logged by file name only.
- The leftover page token is held in memory only. It is compared in constant time and expires after 24 hours, or on restart, or when a new event is created.
- Names on S2 are sorted with `Intl.Collator('und', { sensitivity: 'base' })`, ties by join time (owner's Q1).
- Required questions a guest has not answered show "Needs an answer" on their entry page (owner's Q2).
- The page script writes only `textContent`, values and JSON. One save is in flight per section, and a change made meanwhile is sent after it. Dialogs are native `<dialog>` elements, and focus returns to the control that opened them.

## New wording (shown to the owner with the plan)

- "Not saved: gift expectations can be up to 2,000 characters."
- "Not saved: a question needs some wording."
- "Not saved: something went wrong. Try again."
- "Turn on JavaScript in your browser to change these settings."
- "Join here so your organizer page knows it's you."
- "You joined and are in the draw." / "You're not in the draw."
- "The event was deleted." / "These backup files couldn't be removed. Delete them by hand:"

## How to try it by hand

Follow "By-hand check" in `unit-test-instructions.md`. It covers autosave, questions, take part, keyboard-only use, phone width (NFR5.1) and delete.
