# Unit Test Instructions: U2 Event setup

## Test framework setup and configuration

- Runner: Node.js's built-in `node:test` with `node:assert/strict`; coverage from Node's built-in coverage. No packages (TS5, NFR13.1).
- Prerequisite: Node.js as installed for U1 (`C:\Program Files\nodejs`). Nothing else: tests make their own temporary database, log and backup folders and listen on port 0.
- Helpers: `test/u2/helpers.js` re-exports U1's `startTestApp`, `fixedRandom` and `seedQuestions` and adds `seedGuests`, `organizerUrl`, `saveJson` and a backup-folder option.

## How to run THIS UNIT's tests

From the workspace root:

```
node --test "test/u2/**/*.test.js"
```

This is the command for every Red and Green step. It runs only U2's tests. Step 12 also changes one U1 test (`test/u1/create-event.test.js`, second-event case); after Green, run it on its own:

```
node --test "test/u1/create-event.test.js"
```

## Expected coverage targets

The project floor is at least 80% line coverage of `src/` (team practices, NFR12.1). Build and Test checks it on the full suite of the assembled project, with this separate command:

```
node --test --experimental-test-coverage --test-coverage-lines=80 --test-coverage-exclude="test/**" "test/**/*.test.js"
```

If that command exits non-zero only on the coverage threshold with every test passing, that is recorded with the results, not counted as a failed test. The threshold is never lowered. Standard strategy: 5-8 tests per component (Store compact, each block, each logic module, each request area, the page script).

## Mocking and stubbing guidance

- No mocking of the database: tests use a real SQLite file in a temporary folder. The busy-checkpoint and compaction failures use a thin store wrapper whose `compact` steps return or throw the failure.
- A backup copy that cannot be removed: open the file and keep the handle during the delete (Windows refuses removal of an open file); on other systems the test makes the folder entry read-only instead.
- Clock: pass `now()` for the 24-hour token expiry and join times.
- Randomness: `fixedRandom(seq)` for tokens and secrets.
- Request tests use real HTTP with `fetch`; browser-like headers come from `saveJson` (`Sec-Fetch-Site: same-origin`, `Origin: null`).
- `public/site.js` functions are tested with U1's small fake document; `fetch` is passed in as a function.

## Test data management

- `startTestApp()` makes a fresh folder per test file (database, log, backups) and removes it in `after()`.
- Made-up names (including accented ones such as "Émile") and `@example.com` emails only.
- Erasure tests seed distinctive strings (for example `zz-erase-me-7f3a`) so the raw-byte search cannot match anything else.

## By-hand check (owner, after the automated suite passes)

1. Start the app with `SANTA_DB_PATH=data/check.db` as for the skeleton check.
2. Create an event; change the gift expectations and leave the field: "Saved ✓".
3. Add three questions, mark one Optional, delete one with Cancel then with Delete.
4. Choose "Yes, I'll join like a guest", use "Join from the event page", join, and see "You have joined."
5. Use only the keyboard for steps 2-4 at least once; narrow the window to phone width and check nothing scrolls sideways.
6. Delete the event and see the start page offer a new event.
7. Stop the app and delete `data/check.db*`.
