# Unit Test Instructions: U3 Joining and entries

## Test framework setup and configuration

- Runner: Node.js's built-in `node:test` with `node:assert/strict`; coverage from Node's built-in coverage. No packages (NFR13.1).
- Prerequisite: Node.js as installed for U1 (`C:\Program Files\nodejs`). Nothing else: tests make their own temporary database, log and backup folders and listen on port 0.
- Helpers: `test/u3/helpers.js` re-exports U2's `startTestApp`, `seedGuests`, `saveJson` and `fixedRandom`, and adds `joinAs`, `entryUrl` and `postForm`.

## How to run THIS UNIT's tests

From the workspace root:

```
node --test "test/u3/**/*.test.js"
```

This is the command for every Red and Green step. It runs only U3's tests. Step 9 also changes earlier tests whose requirement changed; after Green, run them on their own:

```
node --test "test/u1/personal-link.test.js" "test/u1/not-found.test.js" "test/u2/take-part.test.js"
```

## Expected coverage targets

The project floor is at least 80% line coverage of `src/` (team practices, NFR12.1). Build and Test checks it on the full suite of the assembled project, with this separate command:

```
node --test --experimental-test-coverage --test-coverage-lines=80 --test-coverage-exclude="test/**" "test/**/*.test.js"
```

If that command exits non-zero only on the coverage threshold with every test passing, that is recorded with the results, not counted as a failed test. The threshold is never lowered. Standard strategy: 5-8 tests per component (the guests block, the entry logic, each request area, the page script).

## Mocking and stubbing guidance

- No mocking of the database: tests use a real SQLite file in a temporary folder.
- Fault injection: wrap a block function (for example `guests.removeGuest` after its first delete, or `updateField` after the first field of a "Save changes") so it throws inside the transaction, then check every row is unchanged.
- Simultaneous requests: send them together with `Promise.all` against the running test server; repeat the draw race several times.
- Clock: pass `now()` for join times; randomness: `fixedRandom(seq)` for secrets and ids.
- Request tests use real HTTP with `fetch`; browser-like headers come from `saveJson` and `postForm` (`Sec-Fetch-Site: same-origin`, `Origin: null`). Cross-site cases set `Sec-Fetch-Site: cross-site`.
- `public/site.js` functions are tested with the fake document U2 built; `fetch` and `reload` are passed in as functions.

## Test data management

- `startTestApp()` makes a fresh folder per test file and removes it in `after()`.
- Made-up names and `@example.com` emails only.
- Erasure tests seed distinctive strings (for example `zz-withdraw-me-4c1e`) so the raw-byte search cannot match anything else.

## By-hand check (owner, after the automated suite passes)

1. Start the app with `SANTA_DB_PATH=data/check.db` as for the skeleton check, and create an event with one required and one optional question.
2. Open the event link on your phone: it says "No one has joined yet."; join; the computer's event page now says "1 person has joined so far."
3. Try joining again with the same email in capitals: refused with the duplicate message, typed values kept.
4. On your phone's personal link, change an answer and leave the field: "Saved ✓". Clear the required answer: "Not saved: Answer this question."
5. Press "Withdraw from event", Cancel, then Withdraw: the page says "This entry was removed." Join again and get a new link.
6. Use only the keyboard for steps 4-5 at least once; narrow the window to phone width and check nothing scrolls sideways.
7. Stop the app and delete `data/check.db*`.
