# Unit Test Instructions: U5 Links and recovery

## Test framework setup and configuration

- **Runner:** Node.js's built-in `node:test` with `node:assert/strict`. Coverage comes from Node's built-in coverage. No packages (NFR13.1).
- **Prerequisite:** Node.js as installed for U1 (`C:\Program Files\nodejs`). Nothing else is needed: tests make their own temporary database, log and backup folders, and listen on port 0 for both the main and the host-only listener.
- **Helpers:** `test/u5/helpers.js` re-exports U4's helpers and adds:
  - `hostGet`, `getJson` and `organizerHtml` (revision 2; `lookupUrl` and `linkPageUrl` are removed with the lookups);
  - `guestIds` and `liveSecretOf`;
  - `countingStore`, counting `run`, `inTransaction`, `get` and `all`.

## How to run THIS UNIT's tests

From the workspace root:

```
node --test "test/u5/**/*.test.js"
```

This is the command for every Red and Green step, and it runs only U5's tests. Revision 2 also narrowed four earlier no-pairing and email checks, because the new warning above the list says "… who they're buying for." (see code-summary.md, Revision 2). To confirm Who has joined is unchanged, also run:

```
node --test "test/u2/who-joined.test.js"
```

## Expected coverage targets

The project floor is at least 80% line coverage of `src/` (team practices, NFR12.1). Build and Test checks it on the full suite of the assembled project, with this separate command:

```
node --test --experimental-test-coverage --test-coverage-lines=80 --test-coverage-exclude="test/**" "test/**/*.test.js"
```

- **Coverage-only failure:** if that command exits non-zero only on the coverage threshold with every test passing, that is recorded with the results, not counted as a failed test.
- **The threshold is never lowered.**
- **Standard strategy:** 5-8 tests per component. The components are the host check, the start-up lines, the guest order, the Access functions, `planLiveUpdate`, each request area, the live update script and the theme.

## Mocking and stubbing guidance

- **No database mocking:** tests use a real SQLite file in a temporary folder.
- **Host-port requests:** `rawRequest` against `app.hostUrl` with an explicit `Host` header. The socket's remote address is really `127.0.0.1` in tests. A non-local remote address is covered by the pure `isHostRequest` tests.
- **Fault injection:** `startTestApp({ wrapStore })` with a store whose `get` or `all` throws for a chosen statement (revision 2: `all` for S2's live-secret read, `get` for the host page's event read).
- **Write and read counting:** `countingStore` wraps `run` and `inTransaction`, because WAL mode hides file-level changes, and `get` and `all`, so the list's two reads can be counted (NFR6.2).
- **Races:** the pairs are sent with `Promise.all` against the running test server 20 times on fresh databases.
- **Randomness:** `fixedRandom(seq)` where a fixed secret helps.
- **Browser-like headers:** `getJson` and `fetch` send `Sec-Fetch-Site: same-origin`. Cross-site cases set `cross-site` or `same-site`.
- **Page script:** `public/site.js` functions are tested with the fake document U2 built and a fake `fetch`. For the live update the fake also has `visibilityState`, a fake clock (`setTimeout`/`clearTimeout` the test advances by hand), a fake `AbortController` and a fake parser that returns fake documents. These run in Node, not a browser: the by-hand check covers the real browser.
- **Style sheet:** the CSS tests read `public/site.css` as text. The contrast test parses the color variables and computes the WCAG ratio.

## Test data management

- `startTestApp()` makes a fresh folder per test file and removes it in `after()`.
- Use made-up names and `@example.com` emails only.

## By-hand check (owner, after the automated suite passes)

1. Start the app with `SANTA_DB_PATH=data/check.db` as for the skeleton check, with Funnel on. Before creating anything, the terminal says "No event is set up yet. Create one at …".
2. On this computer, open `http://127.0.0.1:8081/organizer`. It says "No event has been set up yet." with Create an event.
3. Create an event and have two people join (your phone and an incognito window). Stop the app and start it again. The terminal now shows "Organizer link (keep this private): …" and the hosting-computer address.
4. Open `http://127.0.0.1:8081/organizer` again. It says "Opened on the hosting computer." Open Show organizer link: the link matches the terminal's. Open the organizer page from it.
5. On the organizer page, "Lost a link?" shows the warning and a numbered list: each guest's "name (email)", their link and Copy. Press Copy on one row: it says "Copied" and pasting gives that link.
6. Leave the organizer page open and visible. In an incognito window, a third person joins. Within about 10 seconds, without a refresh, they appear in Who has joined and in the list, and the draw bar changes. Press Tab to a Copy button first: after the update, focus is still on that guest's Copy.
7. Withdraw one guest from their own link. Within about 10 seconds their row is gone from the organizer page.
8. Turn JavaScript off and reload the organizer page: every link still shows and can be selected and copied by hand.
9. On your phone, open `<Funnel address>/organizer`. You get the not-found page.
10. Start the draw from the organizer page. The page shows the drawn bar; the list is still there and shows no matches.
11. Look at the holiday theme on each page (create page, organizer page, event page, your entry, the match page): red and green colors, a candy-stripe band on cards, a mark before headings, and nothing hard to read.
12. At 320 px wide and at 200% zoom, the list rows and the theme fit without sideways scrolling.
13. Write the date, devices and results under "By-hand checks" in `code-summary.md`, then stop the app and delete `data/check.db*`.
