# Code Summary: U5 Links and recovery

Built test-first from `code-generation-plan.md` (Steps 1-17), stories US6.1 and US6.2. No package, library or tool was added. Node built-ins only (NFR13.1). No table, column or index changed.

## What changed

**New source files**
- `src/logic/host-check.js`: the pure `isHostRequest(facts)` and `FORWARDING_HEADERS` (BR2.1, NFR2.3).
- `src/logic/startup.js`: the pure `startupLines({ baseUrl, hostPort, organizerSecret })` (BR3.1).
- `src/pages/guest-link.js`: the no-script "<name>'s personal link" page, plus the shared wording (BR1.3, BR1.4).
- `src/pages/host-organizer.js`: the hosting-computer page and its no-event version (BR2.2, BR2.3).

**Changed source files**
- `src/logic/names.js`: `orderForPicker(rows, collator)`, which sorts by name, then email, then join time (BR1.1, AC6.1.2). `orderNames` now shares its join-time comparison; its behaviour is unchanged.
- `src/blocks/access.js`: `personalSecretFor(guestId)`, `organizerSecret()`, and `isHostRequest(facts)`, which hands off to the pure check (C2).
- `src/pages/organizer.js`: the "Lost a link?" section on S2:
  - a GET form with the labelled "Guest" select and Show their link;
  - the `role="alert"` region;
  - the empty guest-link `<dialog>`.
- `src/pages/routes.js`:
  - `GET /o/:secret/guests/:guestId/link` (JSON) and `GET /o/:secret/link` (page). Both are `organizer: true, crossSiteGet: true`, and both handlers are synchronous and check the id length first.
  - S2 gets the picker rows.
  - `createHostPage` builds the host page.
- `src/server.js`:
  - `organizerRoute` honours `crossSiteGet` and passes `query` to handlers.
  - `respondHost` replaces the host-listener stub.
  - `carriesSecret` matches `/organizer`.
  - `createApp` returns `organizerSecret()`.
  - `main()` prints the start-up lines after the running line.
- `public/site.js`: `wireGuestLink`, built on `wireDialog`, and wired from `startOrganizer`.
- `public/site.css`: `.lost-link-row` (a row on wide screens, stacked under 768 px), the hidden empty alert, and the `<summary>` style on the host page.
- `start-santa.example.ps1`: one comment line.
- `package.json`: the `test:u5` script.

**Tests**
- 19 new files in `test/u5/` (93 tests).
- Two earlier tests changed. See "Earlier tests changed" below.

## The GET cross-site opt-in

`organizerRoute` used to check `Sec-Fetch-Site` only for changes, so S2 still opens from a link in a chat app or mail. A route can now set `crossSiteGet: true`, and its GET is refused when the browser marks it `cross-site` or `same-site`. The refusal is the same not-found as a wrong secret: `{"error":"not-found"}` for JSON, S7a for the page.

Only the two personal-link lookups set it. `same-origin` passes, which covers the page script's fetch and the no-script form sent from S2. `none` passes too, which covers a typed or pasted address. `GET /o/{s}` with `cross-site` still opens S2; a test checks this.

## Earlier tests changed

- **`test/u1/security.test.js`**, the host-only listener test (planned).
  - Before: it expected S7a for every address in U1.
  - Why it changed: U5 BR2.2-BR2.4 changed that requirement.
  - Kept as S7a: `/`, `/organizer` with a foreign Host, `/organizer` with `x-forwarded-for`, `POST /events`, and `/organizer` with no Host match (`localhost:<port+1>`).
  - Moved to the U5 expectations:
    - `/organizer` with Host `127.0.0.1:<host port>` now gets the no-event page.
    - `/site.css` is now served.
  - The test name says so.
- **`test/u2/who-joined.test.js`**, "S2 holds no answer text, email or match" (not in the plan; see Deviations).
  - Before: it asserted that no guest email appears anywhere on S2.
  - Why it changed: U5 BR1.1 / AC6.1.2 requires the picker to show "name (email)", so that two guests with the same name can be told apart. AC1.6.3 itself rules out only answers and matches.
  - Now: no email outside the picker's `<select>`, so Who has joined still shows names only, and each guest appears in the picker as "name (email)".

## Red evidence (unit command `node --test "test/u5/**/*.test.js"`)

| Step | Failing output (excerpt) |
|------|--------------------------|
| 3 Access | `SyntaxError: The requested module '../../src/logic/host-check.js' does not provide an export named 'isHostRequest'` · `tests 4 / pass 3 / fail 1` |
| 6 Logic | `does not provide an export named 'FORWARDING_HEADERS'` · `… 'orderForPicker'` · `… 'startupLines'` · `tests 13 / pass 10 / fail 3` |
| 9 Requests | `tests 78 / pass 40 / fail 38`, among them `✖ answers 200 { name, link } with exactly those keys…`, `✖ with an event: 200, "Opened on the hosting computer."…`, `✖ with guests: a GET form to /o/{s}/link…`, `✖ 10 JSON lookups make no run and no inTransaction call`. Also `test/u1/security.test.js`: `tests 10 / pass 9 / fail 1` |
| 12 Front end | `tests 14 / pass 2 / fail 12`: `✖ submitting the picker is prevented and fetches the lookup…`, `✖ on 200 the dialog opens…`, `✖ under 768 px the row stacks…` |
| 15 Start-up | `✖ start-up lines, restart, host page, lookup and the main-port /organizer, end to end` · `Error: no start-up lines: Secret Santa is running at http://127.0.0.1:65242 (listening on …)` |

Step 4's Green added only a minimal `isHostRequest` (listener check only) so that the Access test passed. The full check came at Step 7, after its own Red.

## New wording

No mockup has these texts (functional design rules.md):

- "That guest is no longer in the event. Reload the page to see who has joined." (the alert in "Lost a link?", and at the top of S2 on the no-script page)
- "Couldn't get the link. Try again."
- "No event has been set up yet." and "Create an event" (host page with no event)
- "Organizer link (keep this private): …", "On this computer you can also open http://127.0.0.1:<port>/organizer" and "No event is set up yet. Create one at …" (terminal)
- "Back to the organizer page" (no-script link page)
- "Personal link": the label above the link field in the dialog and on the no-script page. The mockup's dialog shows the field with no label. A label is needed for accessibility (NFR4.1); performance-design.md names it.
- "Close": the dialog's button, as in the mockup.

The visible change from the mockup is the one the owner chose (Q1): the hosting-computer page is a short page. It shows the event name as its heading, the notice, and "Show organizer link" (a native disclosure). It is not the full organizer page with a notice.

## Deviations from the plan

1. **A second earlier test changed:** `test/u2/who-joined.test.js` (see above). The plan listed only `test/u1/security.test.js`. The U2 test's email assertion conflicted with AC6.1.2; it was narrowed, not removed.
2. **An empty guest id in the JSON lookup's path** (`/o/{s}/guests//link`) answers the S7a page (404), not 404 JSON. The route table never matches an empty segment, so the request never reaches the route. The 65+ character case answers 404 JSON as planned, and the no-script page's empty `?guest=` answers 404 with S2 and the message.
3. **The no-pairing check on the no-script link page** first sets aside that page's own warning paragraph. The warning says "… you'll see who <name> is buying for." by design (BR1.3) and names one guest only; the test checks that too. The JSON lookups and S2 pass `assertNoPairings` unchanged.
4. **The guest id in the JSON lookup's path is not redacted in the error log.** Only the secret segment becomes `***`, as `src/log.js` already does. A guest id opens nothing without the organizer secret, and it is not personal data. The fault test checks that no secret and no query string reach the log.

## By-hand checks

*For the owner to fill in after the automated suite passes. Steps are in `unit-test-instructions.md`, "By-hand check".*

| # | Check | Date | Device(s) | Result |
|---|-------|------|-----------|--------|
| 1 | Fresh start: terminal says "No event is set up yet. Create one at …" | | | |
| 2 | `http://127.0.0.1:8081/organizer` with no event: "No event has been set up yet." and Create an event | | | |
| 3 | After creating an event, two joins and a restart: terminal shows the organizer link and the hosting-computer address | | | |
| 4 | Host page: "Opened on the hosting computer."; Show organizer link matches the terminal; it opens S2 | | | |
| 5 | Lost a link?: dialog names the guest, shows their link and the warning; Copy works; Escape returns focus to Show their link | | | |
| 6 | JavaScript off: the plain page shows the same text, with Back to the organizer page | | | |
| 7 | Phone: `<Funnel address>/organizer` gives the not-found page | | | |
| 8 | After the draw: the lookup still works; S2 lists no matches | | | |
| 9 | 320 px wide and 200% zoom: the picker stacks and the dialog fits | | | |

## How to try it by hand

1. Start the app as for the skeleton check, with a separate data file (`SANTA_DB_PATH=data/check.db`), and watch the terminal: after "Secret Santa is running at …" it says "No event is set up yet. Create one at …".
2. On the hosting computer, open `http://127.0.0.1:8081/organizer` (or the `SANTA_HOST_PORT` you use).
3. Create an event, let two people join, then stop and start the app. The terminal prints the organizer link and the hosting-computer address. The host page now shows "Opened on the hosting computer." and Show organizer link.
4. On the organizer page, scroll to "Lost a link?", pick a guest and press Show their link.
5. Turn JavaScript off and repeat step 4 to see the plain page.
6. When done, stop the app and delete `data/check.db*`.

## Final test run

Full suite with the coverage floor:
`node --test --experimental-test-coverage --test-coverage-lines=80 --test-coverage-exclude="test/**" "test/**/*.test.js"`

- **Tests:** 497, all passing (404 before U5, plus 93 new U5 tests). Exit code 0.
- **Line coverage:** 98.13% (branches 95.13%, functions 98.11%). The 80% floor is met.
- **New U5 modules:** 100% line coverage each (`host-check.js`, `startup.js`, `guest-link.js`, `host-organizer.js`, `access.js`, `names.js`, `organizer.js`). `routes.js` 97.06%, `server.js` 95.97%, `public/site.js` 96.93%.
- **Uncovered:** the start-up printing in `main()` runs in the child process of `startup.e2e.test.js`, which in-process coverage does not count; that test checks the lines it prints.

## Owner decisions (2026-12-23)

- Keep the visible "Personal link" label on the link field.
- Accept the narrowed `test/u2/who-joined.test.js`: emails appear only inside the "Lost a link?" picker.

## Fixes from the owner's by-hand check (2026-12-23)

- **Create event form wiped itself (U2 script, seen in U5's check).** On S1, leaving Gift expectations (for example to pick "Yes, I'll join like a guest") ran the organizer page's auto-save, which found the same `gift-expectations-input` testid with no save address. It sent `PATCH /null`, got 404 and reloaded the page, which cleared the form. Fix: `wireExpectations` in `public/site.js` auto-saves only a field that has `data-save-url`. Red test first in `test/u2/site-js-organizer.test.js`; reproduced and confirmed fixed in headless Chrome (the form keeps its entries; Create event opens the organizer page).
- **Create an event pointed at the Funnel address (owner chose "This computer").** The host page link and the start-up line "No event is set up yet. Create one at …" now use `http://127.0.0.1:<main port>/`, so they work with Funnel off. Tests changed first: `test/u5/host-page.test.js`, `test/u5/startup.test.js`.
- Full suite: 498/498 pass, 98.13% lines, exit 0.

## Revision 2 (2026-12-23)

Built test-first from the revised `code-generation-plan.md` (Steps 1-17), after the owner's by-hand check (functional-design-questions.md Q4-Q7). No package, library or tool was added, and no table, column or index changed. The two fixes above stay as they are: `wireExpectations` auto-saves only a field with `data-save-url`, and the host page and start-up "Create an event" use `http://127.0.0.1:<main port>/`.

### What changed

- **"Lost a link?" is a numbered list (BR1.1-BR1.5, Q5).** `src/pages/organizer.js` shows one warning, then `<ol class="question-list guest-link-list">` with one `<li class="question-row guest-link-row" data-guest-id="…">` per guest. Each row has:
  - the text "name (email)";
  - the C-02 copy field, labelled "<name>'s personal link" and holding `<base>/p/<live secret>`;
  - Copy.

  Ids and test ids come from the row number (`guest-link-1`, `guest-link-1-copy`, …). The picker form, the alert region and the guest-link dialog are removed. The heading has `tabindex="-1"`.
- **The list costs two reads (NFR6.2).** `src/blocks/access.js` has a new `liveGuestSecrets()`: one `SELECT subject_id, secret FROM link_secret WHERE kind = 'guest'`, answered as a Map. `src/pages/routes.js` joins it with `guests.listGuests()` in memory, in picker order and in one synchronous turn. A guest with no live secret at that moment gets no row.
- **Live parts (BR5.1).** Three parts carry `data-live-part`:
  - Who has joined is wrapped in a new `<div class="who-joined">` inside its section, so the take-part choice stays outside the part;
  - the "Lost a link?" section;
  - the draw bar, which also carries `data-draw-state` (`too-few`, `ready` or `locked`).
- **The live update (BR5.1, NFR9.1).** In `public/site.js`:
  - the pure `planLiveUpdate`, plus `LIVE_PARTS`;
  - `takeLiveBaseline` and `wireLiveUpdate(doc, net, clock, baseline)`;
  - `wireCopyButtons(root, clipboard)`.

  `start()` takes the baseline first, wires Copy through `wireCopyButtons(doc, …)` as before, and passes in `DOMParser`, `setTimeout`, `clearTimeout` and `AbortController`. While the page is visible, it reads its own address every 10 s and aborts a read after 8 s. Changed parts are moved in with `importNode` and `replaceWith`. Copy is wired on a swapped "Lost a link?" only, and `wireDraw` runs on a swapped draw bar (it now takes a root). Focus moves to the same control in the same guest's new row, or to the heading if the row is gone. A 404 or a newly drawn answer reloads and stops the checks. `wireGuestLink` is removed.
- **Lookups removed (BR1.2).** `src/pages/routes.js` loses both lookup routes and `personalLinkFor`. `src/server.js` loses `queryOf` and the `crossSiteGet` flag, so `organizerRoute` checks cross-site only for changes again. `src/pages/guest-link.js` is deleted.
- **Holiday theme (BR6.1).** `public/site.css` only:
  - New variables `--color-snow` (#f3f7f4, now the page tint) and `--color-stripe-light` (#ffffff).
  - h1 is red and h2 is green.
  - A 6 px red-and-white candy stripe is drawn as a background layer, with padding-top +6 px, on `.site-header`, `.page-section`, `.question-row` (now a bordered, rounded card) and `.confirm-dialog`.
  - A gift mark before h1 and a snowflake before section h2s, each with `/ ""` alternative text.
  - No `url(`, `@import`, `@keyframes`, `animation` or `transition`. The CSP is unchanged.
  - The picker's `.lost-link-row` and `.lost-link-message` rules are gone. New rules: `.lost-link-warning`, `.guest-link-list` (`list-style: decimal`), `.guest-link-row` (a block, not the editor grid) and `.guest-link-name`.

### Removed addresses

- `GET /o/{organizerSecret}/guests/{guestId}/link` (the JSON lookup)
- `GET /o/{organizerSecret}/link?guest={guestId}` (the no-script link page)

Both are now unknown addresses: they answer the S7a page with 404, even with the organizer secret (tested in `test/u5/link-security.test.js` and `test/u5/startup.e2e.test.js`).

### Tests deleted or rewritten, and why

- **Deleted, because their requirement was removed:**
  - `test/u5/link-lookup.test.js` (the JSON lookup);
  - `test/u5/link-page.test.js` (the no-script page);
  - `test/u5/site-js-guest-link.test.js` (the picker's dialog script).
- **Rewritten, because their requirement changed:**
  - `lost-link.test.js`: the warning, the list, its rows and order, after the draw, withdrawn and rejoined guests, the heading, `data-live-part` and `data-draw-state`.
  - `link-security.test.js`: S2's secret check, the removed addresses, cross-site GET, headers, HTML in names, no pairing, S2 not depending on the matches table, and nothing logged.
  - `read-only.test.js`: 20 S2 loads and 20 host-page loads write nothing, and the list makes exactly two reads.
  - `race.test.js`: S2 against a withdrawal and against a draw.
  - `faults.test.js`: the fault is `all` on the live-secret read.
  - `performance.test.js`: S2 and the host page only.
  - `lost-link-css.test.js`: the picker rules are gone, the list is numbered, and nothing is wider than 320 px.
  - `startup.e2e.test.js` step 4: Ana's row link opens her entry, and the old lookup address answers 404.
- **Changed:**
  - `test/u5/helpers.js`: `organizerHtml` added; `countingStore` also counts `get` and `all`; `lookupUrl` and `linkPageUrl` removed.
  - `test/u5/runner.test.js`.
  - `test/u5/access.test.js`: 4 new `liveGuestSecrets` tests.
- **New:** `test/u5/live-update.test.js` (8 tests), `test/u5/site-js-live-update.test.js` (20 tests) and `test/u5/theme.test.js` (8 tests).
- **Earlier units (not in the plan; see the deviations).** The new warning says "… who they're buying for." and names no one. So the checks below set aside exactly that one fixed paragraph, and nothing else, before checking that no pairing is shown:
  - `test/u4/helpers.js` `assertNoPairings`, used by `test/u4/draw-run.test.js`, `test/u4/draw.e2e.test.js` and `test/u5/link-security.test.js`;
  - `test/u1/draw.test.js`;
  - `test/u2/who-joined.test.js`, whose email check now reads the "Lost a link?" section where it used to read the picker's `<select>`.

### Red evidence (unit command `node --test "test/u5/**/*.test.js"`)

| Step | Failing output (excerpt) |
|------|--------------------------|
| 2 Helpers | `test/u5/runner.test.js`: `tests 4 / pass 1 / fail 3` · `TypeError [Error]: organizerHtml is not a function` |
| 3 Access | `tests 97 / pass 93 / fail 4` · `TypeError [Error]: blocks.access.liveGuestSecrets is not a function` |
| 6 Logic | `test/u5/live-update.test.js`: `SyntaxError: The requested module '../../public/site.js' does not provide an export named 'LIVE_PARTS'` · `tests 1 / fail 1` |
| 9 Requests | `tests 106 / pass 89 / fail 17`, among them `✖ with guests: the warning first, then an ol guest-link-list…`, `✖ the removed lookup addresses answer S7a even with the organizer secret`, `✖ S2 with 20 guests makes exactly two store reads for the list…`, `✖ a fault in the link list's read logs one line…`, `✖ the lookup-address helpers are removed with the lookups` |
| 12 Front end | `tests 92 / pass 80 / fail 12` · `SyntaxError: … does not provide an export named 'LIVE_INTERVAL_MS'` (site-js-live-update.test.js), `✖ the header and each card have the candy stripe as a background layer…`, `✖ text and accent colors reach 4.5:1…`, `✖ the picker's .lost-link-row and alert styles are removed` |
| 15 End to end | After Step 10's Green, the old step 4 failed: `✖ start-up lines, … end to end` · `AssertionError: Ana is in the picker`. It was then rewritten to read the row. |

### New wording

- "Send each link only to that guest. If you open one yourself, you'll see who they're buying for." (above the list)
- "<name>'s personal link" (each row's field label)
- Removed: "That guest is no longer in the event. Reload the page to see who has joined.", "Couldn't get the link. Try again.", "Back to the organizer page", "Show their link", "Personal link" (the dialog's label) and the "Guest" picker label.

### Deviations from the plan

1. **The lookup helpers were removed at Step 10, not Step 2,** and their "removed" assertion was added at Step 9. Removing them at Step 2 would have stopped seven old test files from loading during Steps 3-8, breaking "keep the whole suite green". For the same reason, at Step 2 the old `read-only.test.js` was made to compare only the write counts, once `countingStore` gained `get` and `all`.
2. **Four checks in earlier units changed (the plan said none).** They are the U1, U2 and U4 checks listed above. Their requirement changed with Q5, because the owner-approved warning contains "buying for". Each change sets aside only that exact paragraph. The U2 email check moved from the removed picker to the "Lost a link?" section. **For the owner to confirm.**
3. **Step 15 was done during Step 10,** so that the suite was green from Step 11 on.
4. **Script interface details the plan left open:**
  - `wireLiveUpdate` takes an optional 4th argument, the baseline, which `start()` takes first. Its `net` holds `fetchFn`, `reload`, `parseHtml`, `path`, `abort` and `clipboard`.
  - `planLiveUpdate` reads the answer's drawn state from `next.drawn`.
  - `LIVE_PARTS`, `LIVE_INTERVAL_MS`, `LIVE_TIMEOUT_MS` and `takeLiveBaseline` are exported for tests.
  - After a 404 or drawn reload, no further check is scheduled.
5. **Who has joined's live part is a new wrapper `<div class="who-joined">`** inside its section, not an attribute on the section, so the take-part choice is never swapped. The snowflake rule therefore also matches `.who-joined > h2`.
6. **The empty state follows the rows.** "No one has joined yet." shows when no guest has a live secret, which happens only in a race with a withdrawal or with test-seeded guests. The plan's wording was "no guests".
7. **Question-editor rows look different.** They are now bordered, rounded cards with the stripe. BR6.1 names question rows as cards, so this is part of the theme rather than a change of layout or wording.

### By-hand checks (revision 2)

Steps are in `unit-test-instructions.md`, "By-hand check" (steps 1-13). They replace the table above, which was for the picker. The live update and the theme run only in a real browser here, so these checks are the browser proof; the automated script tests use a fake document.

| # | Check | Date | Device(s) | Result |
|---|-------|------|-----------|--------|
| 1-2 | Fresh start line; host page with no event and Create an event | 2026-12-23 | This computer (terminal, 127.0.0.1:8081) | Pass |
| 3-4 | Restart lines; host page shows the organizer link | 2026-12-23 | This computer (terminal, 127.0.0.1:8081) | Pass |
| 5 | Warning and numbered list; Copy says "Copied" and pastes the link | 2026-12-23 | Computer browser | Pass |
| 6 | A third guest joins: Who has joined, the list and the draw bar update within about 10 s; focus stays on that guest's Copy | 2026-12-23 | Computer browser + incognito window | Pass |
| 7 | A withdrawn guest's row goes within about 10 s | 2026-12-23 | Computer browser + incognito window | Pass |
| 8 | JavaScript off: every link shows and can be selected | 2026-12-23 | Computer browser | Pass |
| 9 | Phone: `<Funnel address>/organizer` gives not-found | 2026-12-23 | iPhone (Funnel) | Pass |
| 10 | After the draw: the drawn bar, the list still there, no matches | 2026-12-23 | Computer browser, incognito window, iPhone (Funnel) | Pass |
| 11 | Holiday theme on each page, nothing hard to read | 2026-12-23 | Computer browser, incognito window, iPhone (Funnel) | Pass |
| 12 | 320 px wide and 200% zoom: rows and theme fit | 2026-12-23 | iPhone; computer browser at 200% zoom | Pass |

All 12 checks passed. Keyboard-only use of the organizer page also passed. Recorded from the owner's answers in chat (messages e88a5e33 and 56e5cf0e); the owner reviewed in Claude Desktop, where this file is read-only.

### Final test run (revision 2)

`node --test --experimental-test-coverage --test-coverage-lines=80 --test-coverage-exclude="test/**" "test/**/*.test.js"`

- **Tests:** 516, all passing (111 in U5). Exit code 0.
- **Line coverage:** 98.05% (branches 95.16%, functions 98.42%). The 80% floor is met.
- **Changed modules:** `access.js` and `organizer.js` 100%, `public/site.js` 96.89%, `routes.js` 96.83%, `server.js` 95.93%.

### Real-browser check after the build (2026-12-23)

The conductor ran the organizer page in headless Chrome against a scratch copy of the app on port 8090.

- **Live update works.** Alice and Bob joined. With focus on Alice's Copy, Carol joined. Within 12 s:
  - Who has joined read 3 people, Carol's row appeared, and the draw bar changed to "3 people are in." (`ready`).
  - Focus was still on Alice's Copy.
  - Carol's new Copy worked, and the new Start the draw opened its dialog.
  - There were no script errors.
- **Fixed: the list's numbers did not show.** The rows are cards, so the `ol`'s own numbers were hidden.
  - Red: a new test in `test/u5/lost-link.test.js` ("each row shows its number first") failed with `actual: []`.
  - Green: each row now starts with `<span class="question-number" aria-hidden="true">n</span>`, the same way a question row does. `.question-row.guest-link-row` is a two-column grid: the number, then the name and link.
  - Two tests changed because the layout they checked changed: `test/u5/lost-link-css.test.js` (it now checks the grid, not `list-style: decimal` and `display: block`), and `test/u5/startup.e2e.test.js` (its row pattern now includes the number).
- **Full suite after the fix:** 517 tests, 517 pass, 98.05% lines, exit 0.
