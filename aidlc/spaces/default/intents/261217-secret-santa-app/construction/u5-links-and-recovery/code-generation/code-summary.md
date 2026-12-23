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
