# Unit Test Instructions: U1 Walking skeleton

## Test framework setup and configuration

- Runner: Node.js's built-in `node:test` with `node:assert/strict`; coverage from Node's built-in coverage. No packages (TS6, NFR12.1).
- Prerequisite: Node.js LTS 22.13 or newer installed (plan Step 1). Nothing else: tests make their own temporary database, log and backup folders and listen on port 0.
- If the installed Node.js still needs `--experimental-sqlite`, every command below gets that flag after `node` (recorded in the code summary).

## How to run THIS UNIT's tests

From the workspace root:

```
node --test "test/u1/**/*.test.js"
```

This is the command for every Red and Green step. It runs only U1's tests.

## Expected coverage targets

The project floor is at least 80% line coverage of `src/` (team practices, NFR12.1). Build and Test checks it on the full suite of the assembled project, with this separate command:

```
node --test --experimental-test-coverage --test-coverage-lines=80 --test-coverage-exclude="test/**" "test/**/*.test.js"
```

If that command exits non-zero only on the coverage threshold with every test passing, that is recorded with the results, not counted as a failed test. The threshold is never lowered.

## Mocking and stubbing guidance

- Randomness is passed in: tests use `fixedRandom(seq)` for the draw and secrets; never mock `node:crypto` globally (NFR12.2).
- No mocking of the database: tests use a real SQLite file in a temporary folder.
- Request tests use real HTTP with `fetch` against `startTestApp()`; faults are injected by passing a store wrapper that throws at a named point.
- Clock: pass a `now()` function where a timestamp is asserted.
- `public/site.js` functions are tested with a small fake document object; no browser.

## Test data management

- `startTestApp()` makes a fresh folder per test file and removes it in `after()`.
- Questions are seeded with `seedQuestions()` (U2 builds the editor).
- Test data uses made-up names and `@example.com` emails only.

## By-hand skeleton check (owner, after the automated suite passes)

1. Install Tailscale (with the owner's yes), sign in, enable HTTPS and Funnel for the computer.
2. Copy `start-santa.example.ps1` to `start-santa.ps1`, set `SANTA_BASE_URL` to the Funnel address and `SANTA_DB_PATH=data/check.db`, run it, then `tailscale funnel --bg 8080`.
3. On the computer, create the event; on a phone (mobile data, not home Wi-Fi), open the event link and join; join a second person; start the draw; open the phone's personal link and see the match.
4. Open `<Funnel address>/organizer` on the phone and see the not-found page.
5. Stop the app, `tailscale funnel reset`, delete `data/check.db*`.
