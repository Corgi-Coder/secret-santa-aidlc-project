# Unit Test Instructions: U5 Links and recovery

## Test framework setup and configuration

- **Runner:** Node.js's built-in `node:test` with `node:assert/strict`. Coverage comes from Node's built-in coverage. No packages (NFR13.1).
- **Prerequisite:** Node.js as installed for U1 (`C:\Program Files\nodejs`). Nothing else is needed: tests make their own temporary database, log and backup folders, and listen on port 0 for both the main and the host-only listener.
- **Helpers:** `test/u5/helpers.js` re-exports U4's helpers and adds:
  - `hostGet`, `lookupUrl`, `linkPageUrl` and `getJson`;
  - `guestIds` and `liveSecretOf`;
  - `countingStore`.

## How to run THIS UNIT's tests

From the workspace root:

```
node --test "test/u5/**/*.test.js"
```

This is the command for every Red and Green step, and it runs only U5's tests. Step 9 also changes one earlier test whose requirement changed. After Green, run it on its own:

```
node --test "test/u1/security.test.js"
```

## Expected coverage targets

The project floor is at least 80% line coverage of `src/` (team practices, NFR12.1). Build and Test checks it on the full suite of the assembled project, with this separate command:

```
node --test --experimental-test-coverage --test-coverage-lines=80 --test-coverage-exclude="test/**" "test/**/*.test.js"
```

- **Coverage-only failure:** if that command exits non-zero only on the coverage threshold with every test passing, that is recorded with the results, not counted as a failed test.
- **The threshold is never lowered.**
- **Standard strategy:** 5-8 tests per component. The components are the host check, the start-up lines, the picker order, the Access functions, each request area and the page script.

## Mocking and stubbing guidance

- **No database mocking:** tests use a real SQLite file in a temporary folder.
- **Host-port requests:** `rawRequest` against `app.hostUrl` with an explicit `Host` header. The socket's remote address is really `127.0.0.1` in tests. A non-local remote address is covered by the pure `isHostRequest` tests.
- **Fault injection:** `startTestApp({ wrapStore })` with a store whose `get` throws for a chosen statement.
- **Write counting:** `countingStore` wraps `run` and `inTransaction`, because WAL mode hides file-level changes.
- **Races:** the pairs are sent with `Promise.all` against the running test server 20 times on fresh databases.
- **Randomness:** `fixedRandom(seq)` where a fixed secret helps.
- **Browser-like headers:** `getJson` and `fetch` send `Sec-Fetch-Site: same-origin`. Cross-site cases set `cross-site` or `same-site`.
- **Page script:** `public/site.js` functions are tested with the fake document U2 built and a fake `fetch`. The CSS test reads `public/site.css` as text.

## Test data management

- `startTestApp()` makes a fresh folder per test file and removes it in `after()`.
- Use made-up names and `@example.com` emails only.

## By-hand check (owner, after the automated suite passes)

1. Start the app with `SANTA_DB_PATH=data/check.db` as for the skeleton check, with Funnel on. Before creating anything, the terminal says "No event is set up yet. Create one at …".
2. On this computer, open `http://127.0.0.1:8081/organizer`. It says "No event has been set up yet." with Create an event.
3. Create an event and have two people join (your phone and an incognito window). Stop the app and start it again. The terminal now shows "Organizer link (keep this private): …" and the hosting-computer address.
4. Open `http://127.0.0.1:8081/organizer` again. It says "Opened on the hosting computer." Open Show organizer link: the link matches the terminal's. Open the organizer page from it.
5. On the organizer page, under "Lost a link?", choose a guest and press Show their link. The dialog names them, shows their link and the warning. Copy works. Press Escape: focus is back on Show their link.
6. Turn JavaScript off and repeat step 5. A plain page shows the same text, with "Back to the organizer page".
7. On your phone, open `<Funnel address>/organizer`. You get the not-found page.
8. Start the draw, then repeat step 5. The lookup still works, and the organizer page lists no matches.
9. At 320 px wide and at 200% zoom, the picker stacks and the dialog fits.
10. Write the date, devices and results under "By-hand checks" in `code-summary.md`, then stop the app and delete `data/check.db*`.
