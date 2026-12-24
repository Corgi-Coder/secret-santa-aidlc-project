# Unit Test Instructions: U4 Draw rules

## Test framework setup and configuration

- Runner: Node.js's built-in `node:test` with `node:assert/strict`; coverage from Node's built-in coverage. No packages (NFR13.1).
- Prerequisite: Node.js as installed for U1 (`C:\Program Files\nodejs`). Nothing else: tests make their own temporary database, log and backup folders and listen on port 0.
- Helpers: `test/u4/helpers.js` re-exports U3's helpers and adds `drawUrl`, `postDraw`, `matchCount` and `assertNoPairings`.

## How to run THIS UNIT's tests

From the workspace root:

```
node --test "test/u4/**/*.test.js"
```

This is the command for every Red and Green step. It runs only U4's tests. Step 9 also changes one earlier test whose requirement changed; after Green, run it on its own:

```
node --test "test/u1/draw.test.js"
```

## Expected coverage targets

The project floor is at least 80% line coverage of `src/` (team practices, NFR12.1). Build and Test checks it on the full suite of the assembled project, with this separate command:

```
node --test --experimental-test-coverage --test-coverage-lines=80 --test-coverage-exclude="test/**" "test/**/*.test.js"
```

If that command exits non-zero only on the coverage threshold with every test passing, that is recorded with the results, not counted as a failed test. The threshold is never lowered. Standard strategy: 5-8 tests per component (the draw rules, the draw block, the missing-answers count, each request area, the page script).

## Mocking and stubbing guidance

- No mocking of the database: tests use a real SQLite file in a temporary folder.
- Fault injection: pass the draw block a `computeMatches` whose pairs make the second insert fail, or wrap `store.run` to throw after the first match insert, inside the transaction; then check zero matches and status `open`.
- Simultaneous actions: call the block functions in both orders directly (no timing), then send each pair with `Promise.all` against the running test server 20 times on fresh databases.
- Randomness: `fixedRandom(seq)` for secrets, ids and the draw.
- Request tests use real HTTP with `fetch`; browser-like headers come from `postDraw`, `saveJson` and `postForm` (`Sec-Fetch-Site: same-origin`, `Origin: null`). Cross-site cases set `Sec-Fetch-Site: cross-site`.
- `public/site.js` functions are tested with the fake document U2 built; the CSS test reads `public/site.css` as text.

## Test data management

- `startTestApp()` makes a fresh folder per test file and removes it in `after()`.
- Made-up names and `@example.com` emails only.

## By-hand check (owner, after the automated suite passes)

1. Start the app with `SANTA_DB_PATH=data/check.db` as for the skeleton check, and create an event with one required question.
2. Have two people join (your phone and an incognito window): the bar says "At least 3 people must join first" and Start the draw is greyed out.
3. A third person joins: the bar says "3 people are in." Then add a second required question (the three who joined have not answered it).
4. Press Start the draw: the dialog says nobody can join, edit or withdraw afterwards and that 3 people haven't answered every required question. Press Escape: focus is back on Start the draw. Press it again and confirm.
5. The bar says "The draw has started. Everything is locked." and no matches are shown. Each guest's link shows their match.
6. Before the draw (with a fresh event), shrink the window to under 480 px tall, then zoom to 200%: the draw bar sits at the end of the page and covers nothing. Tab through the page with the bar fixed: no focused item hides behind it.
7. Write the date, devices and results under "By-hand checks" in `code-summary.md`, then stop the app and delete `data/check.db*`.
