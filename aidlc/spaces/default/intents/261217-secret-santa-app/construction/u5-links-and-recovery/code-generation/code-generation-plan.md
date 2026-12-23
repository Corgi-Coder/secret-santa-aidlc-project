# Code Generation Plan: U5 Links and recovery

## Summary

- **Builds.** Two ways back in when a link is lost:
  - The "Lost a link?" picker on the organizer page. It shows a guest's personal link in a dialog with Copy and the warning, or on a plain page when scripts are off. It works before and after the draw and never lists matches.
  - The short page on the hosting computer, at `http://127.0.0.1:<SANTA_HOST_PORT>/organizer`. It shows the organizer link, or says no event is set up yet.
  - The organizer link printed in the terminal at every start.
  - Tests proving a guest coming through Funnel can never reach the hosting-computer page.
  - Both link lookups refuse cross-site requests, even though they are GETs.
  - No new tools or packages.
- **Touches:**
  - New: `src/logic/host-check.js`, `src/logic/startup.js`, `src/pages/guest-link.js`, `src/pages/host-organizer.js`, `test/u5/`.
  - Changed: `src/logic/names.js`, `src/blocks/access.js`, `src/pages/organizer.js`, `src/pages/routes.js`, `src/server.js`, `public/site.js`, `public/site.css`, `start-santa.example.ps1` (one comment), `package.json` (`test:u5` script).
  - Earlier tests whose requirement changed: `test/u1/security.test.js`, whose host-port test expected S7a for everything in U1.
- **Tests:** about 50 node:test tests:
  - unit tests for the host check, the start-up lines, the picker order and the new Access functions;
  - request tests over real HTTP on both listeners;
  - a script test with the fake document;
  - a start-up test running the real server;
  - fault, timing and race tests.

Inputs: `construction/u5-links-and-recovery/functional-design/` (functional-spec.md, rules.md BR1.1-BR4.1, entities.md, functional-design-questions.md Q1-Q3), `nfr-requirements/` (all), `nfr-design/` (all), `inception/contract-design/contract-summary.md`, `inception/units-generation/unit-of-work.md`, `inception/requirements-analysis/requirements.md`, `inception/refined-mockups/` (mockups.md S2 "Lost a link?", the personal-link dialog, the hosting-computer notice; interaction-spec.md C-06), U1's `infrastructure-design/infrastructure-specification.md`. Infrastructure Design was skipped for U5 (no infrastructure change). Stories: US6.1, US6.2.

Method: TDD, per the Testing Contract. For each layer, write the failing tests and record the failing output of the unit-scoped command (Red), write just enough code (Green), and improve it while the tests stay green (Refactor). Then the whole suite stays green. Code style: 2 spaces, LF, single quotes, semicolons, camelCase, UPPER_SNAKE constants, kebab-case CSS classes and `data-testid` values, requirement and rule IDs in comments. No packages: only `node:` modules and built-ins.

Data model: no table, column, index or constraint is added or changed. U5 only reads `guest`, `event` and `link_secret`. The store's behaviour does not change, so the data-model layer has no Red/Green steps of its own.

## Steps

### Setup

- [x] **Step 1: Project structure.** Create `test/u5/` and the new empty modules named in Touches. `package.json` gets a `test:u5` script (`node --test "test/u5/**/*.test.js"`); no dependency is added. (NFR13.1)
- [x] **Step 2: Test runner.** `test/u5/helpers.js` re-exports U4's helpers and adds:
  - `hostGet(app, path, headers)`: a raw request to `app.hostUrl` with `Host: 127.0.0.1:<host port>` unless given;
  - `lookupUrl(app, guestId)`;
  - `linkPageUrl(app, guestId)`;
  - `getJson(url, headers)`, browser-like with `Sec-Fetch-Site: same-origin`;
  - `guestIds(app)`;
  - `liveSecretOf(app, guestId)`;
  - `countingStore(store)`, which counts `run` and `inTransaction` calls.

  A smoke test, `test/u5/runner.test.js`, proves the unit-scoped command runs. Record the command in `unit-test-instructions.md`. (NFR12.1)

### Repository / data access (Access block)

- [x] **Step 3: Red.** `test/u5/access.test.js`:
  - `personalSecretFor(guestId)` returns the live guest secret, and none for an unknown id and for a withdrawn guest. After withdraw and rejoin, it returns the new secret and the old one resolves to removed.
  - `organizerSecret()` returns the secret that resolves to `organizer`, and none after the event is deleted.
  - `access.isHostRequest(facts)` gives the same answers as the pure function.
  - (BR1.2, BR2.2, BR3.1, R-01)

  Record the failing output.
- [x] **Step 4: Green.** `src/blocks/access.js` gains `personalSecretFor`, `organizerSecret` and `isHostRequest`. The last one delegates to `src/logic/host-check.js`.
- [x] **Step 5: Refactor** while green; run the whole suite.

### Business logic (pure; NFR12.2)

- [x] **Step 6: Red.**
  - `test/u5/host-check.test.js` gives TRUE only for: `listener: 'host'`; remote `127.0.0.1`, `::1` or `::ffff:127.0.0.1`; Host `127.0.0.1:<boundPort>` or `localhost:<boundPort>`, in any case; and no forwarding header.
  - It gives FALSE for each of the following on its own:
    - `listener: 'main'`;
    - remote `192.168.1.5`;
    - Host `evil.example:<port>`, `127.0.0.1:<other port>`, `127.0.0.1` with no port, or missing;
    - each of `forwarded`, `via`, `x-forwarded-for`, `x-forwarded-host`, `x-forwarded-proto`, `x-real-ip`, `tailscale-funnel-request`, `tailscale-user-login`.
  - (BR2.1, NFR2.3)
  - `test/u5/startup.test.js`: `startupLines` with a secret gives exactly the two lines from observability-design.md; with none, it gives the "No event is set up yet. Create one at <base>/" line. (BR3.1)
  - `test/u5/picker-order.test.js`: `orderForPicker` sorts by name ignoring case and accents, then by email, then by join time. Two "Alex" entries are told apart by email. It returns a new array. (BR1.1, AC6.1.2)

  Record the failing output.
- [x] **Step 7: Green.** New `src/logic/host-check.js` and `src/logic/startup.js`; `orderForPicker` in `src/logic/names.js`.
- [x] **Step 8: Refactor** while green; run the whole suite.

### API / endpoint (pages and JSON over real HTTP)

- [x] **Step 9: Red.** Request tests with `fetch` and raw requests against `startTestApp()`:
  - `test/u5/lost-link.test.js` (US6.1), "Lost a link?" on S2:
    - With no guests: "No one has joined yet." and no form.
    - With guests: a GET form to `/o/{s}/link` with a labelled select "Guest", options "name (email)" in picker order with guest ids as values, the organizer's own entry included, and a Show their link button.
    - The same after the draw.
    - S2 holds no guest's personal secret.
    - (BR1.1, AC6.1.2, AC6.1.3, NFR1.2)
  - `test/u5/link-lookup.test.js` (US6.1), the JSON lookup:
    - It answers `{ name, link }` with exactly those keys, and the link opens that guest's entry. After the draw it still answers, and the link opens their match.
    - It answers 404 JSON for an unknown id, a withdrawn guest, and an id of 0 or 65+ characters.
    - (BR1.2, AC6.1.1, AC6.1.3, NFR9.1)
  - `test/u5/link-page.test.js`, the no-script page:
    - It shows the heading "<name>'s personal link", the link field, Copy, the warning "Send this only to <name>. If you open it yourself, you'll see who <name> is buying for." and "Back to the organizer page".
    - An unknown, withdrawn, empty or repeated `guest` answers 404 with S2 and the not-in-event text at the top.
    - (BR1.4, BR1.3 wording)
  - `test/u5/link-security.test.js`:
    - Both lookups with a personal secret, a wrong secret and none get the identical not-found answer.
    - `Sec-Fetch-Site: cross-site` and `same-site` get 404 with no link in the body; `same-origin` and `none` get the link.
    - `GET /o/{s}` with `cross-site` still opens S2.
    - The headers on both are CSP, nosniff, `no-store` and `no-referrer`.
    - A guest named `<b>x</b><script>alert(1)</script>` shows as text in the picker and the page and as a JSON string.
    - After a draw with 3 and with 20 guests, S2 and every lookup pass `assertNoPairings`.
    - Refusals write nothing to the error log.
    - (NFR1.1, NFR2.1, NFR2.2, NFR2.6, NFR3.1, NFR11.1)
  - `test/u5/host-page.test.js` (US6.2):
    - On the host port, from 127.0.0.1 with a good Host:
      - With an event, 200 with "Opened on the hosting computer.", a `<details>` "Show organizer link" holding the organizer link field, Copy, "Organizer link — keep this private" and "Open the organizer page". It holds no form and has `Referrer-Policy: no-referrer` and `no-store`.
      - With no event, "No event has been set up yet." and "Create an event" linking to `<base>/`.
      - After the event is deleted, the no-event page.
    - Each of these gets S7a, byte for byte the main listener's unknown-address page:
      - a foreign Host, a wrong port in Host, and each forwarding header;
      - `POST /organizer`, `GET /`, `GET /o/<secret>` and `GET /p/<secret>` on the host port.
    - `GET /site.css` and `/site.js` on the host port are served.
    - (BR2.1-BR2.4, AC6.2.1, NFR2.3, NFR2.5, NFR2.6)
  - `test/u5/guest-route.test.js` (AC6.2.2): `/organizer` on the main listener gets S7a, from 127.0.0.1, with no headers, with each forwarding header, and with `Host` set to the base address. (BR4.1 (1), NFR2.4)
  - `test/u5/read-only.test.js`: with `countingStore`, 10 lookups, 10 link pages and 10 host-page loads make zero `run` and `inTransaction` calls. (NFR7.2)
  - `test/u5/race.test.js`: a withdrawal and a lookup for the same guest sent together 20 times on fresh databases; the answered link, if any, resolves to removed. A draw and a lookup together answer the same link. (NFR10.1, NFR10.2)
  - `test/u5/faults.test.js`: a store whose `get` throws for the `guest` read (lookups) or the `event` read (host page). Each fault writes exactly one error-log line with `***` for any secret, and answers the fault page with status 500. (NFR11.3)
  - `test/u5/performance.test.js`: with 20 guests and 20 questions, 20 runs each of S2, the lookup, the link page and the host page, each under 1 second. (NFR6.1)
  - Earlier test whose requirement changed: in `test/u1/security.test.js`, "the host-only listener answers S7a to every address in U1" now keeps its S7a cases. These are `/`, `/organizer` with a foreign Host, `/organizer` with `x-forwarded-for`, `POST /events`, and `/organizer` with no Host match. It moves the 127.0.0.1-Host `/organizer` case and `/site.css` to the U5 expectations: the no-event page and the stylesheet. This is listed in `code-summary.md`.

  Record the failing output.
- [x] **Step 10: Green.**
  - `src/pages/routes.js`:
    - `GET /o/:secret/guests/:guestId/link` with `organizer: true, json: true, body: 'none', crossSiteGet: true`.
    - `GET /o/:secret/link` with `organizer: true, body: 'none', crossSiteGet: true`.
    - Both handlers are synchronous, with no `await` between the guest read and the secret read, and check the id length first.
    - The organizer page gets the picker rows.
  - `src/pages/organizer.js`: the "Lost a link?" section, the alert region and the guest-link `<dialog>`, with exact wording and a `data-testid` on every control.
  - New `src/pages/guest-link.js` and `src/pages/host-organizer.js`, built with `layout()` and `copyLink()`.
  - `src/server.js`:
    - `organizerRoute` checks cross-site when the method is not GET or `route.crossSiteGet` is set.
    - `respondHost` replaces the host-listener stub. It builds facts from `req.socket.remoteAddress`, `req.headers.host`, `Object.keys(req.headers)` and `hostServer.address().port`.
    - `carriesSecret` matches `/organizer`.
    - `createApp` returns `organizerSecret()`.
- [x] **Step 11: Refactor** while green; run the whole suite.

### Frontend behavior (`public/site.js`, `public/site.css`)

- [x] **Step 12: Red.**
  - `test/u5/site-js-guest-link.test.js`, with the fake document U2 built:
    - Submitting the picker form is prevented and fetches the lookup for the chosen id.
    - On 200 the dialog opens with the heading, link and warning set by `textContent`/`value`, and focus on the link field.
    - Close or Escape closes it, empties the field, heading and warning, and returns focus to Show their link.
    - On 404 the alert says "That guest is no longer in the event. Reload the page to see who has joined."
    - On a network failure the alert says "Couldn't get the link. Try again."
    - A name with HTML stays text.
    - Without `showModal`, nothing is wired and the form submits normally.
    - (BR1.3, NFR4.1, NFR3.1, R-06 of the NFR design review)
  - `test/u5/lost-link-css.test.js` reads `public/site.css` and checks `.lost-link-row` stacks under `max-width: 767px`. (NFR5.1)

  Record the failing output.
- [x] **Step 13: Green.** `public/site.js`: `wireGuestLink` built on `wireDialog`, hooked at start-up when the picker is present. `public/site.css`: the `.lost-link-row` rules.
- [x] **Step 14: Refactor** while green; run the whole suite.

### Start-up, end to end, environment and documentation

- [x] **Step 15: Red then Green: start-up and end to end.** `test/u5/startup.e2e.test.js` starts `src/server.js` as a child process with temporary settings.
  1. With a fresh database, standard output has the running line and then "No event is set up yet. Create one at <base>/".
  2. Create an event, two guests join, then restart. Standard output now has "Organizer link (keep this private): <base>/o/<secret>" and the hosting-computer address with the bound host port, and the error log holds no secret.
  3. The host page on that port shows the same organizer link.
  4. On S2, the lookup for a guest gives a link that opens their entry.
  5. `/organizer` on the main port is S7a.

  `main()` prints `startupLines` after the running line. (BR3.1, NFR11.2, NFR7.1)
- [x] **Step 16: Environment and full suite.** No new setting. `start-santa.example.ps1` gains the comment "Run this in a terminal window and do not redirect its output: it prints the organizer link." Run the full suite with the 80% coverage floor.
- [x] **Step 17: Documentation and traceability.** IDs in code comments; `source-manifest.json`; `traceability.json`. `README.md` and the owner's other files are left as they are. `code-summary.md` covers:
  - what changed;
  - the new GET cross-site opt-in;
  - the earlier test changed and why;
  - the new wording;
  - a "By-hand checks" section for the owner to fill in;
  - how to try it by hand.

## Story to step map

| Story | Steps |
|-------|-------|
| US6.1 Re-share a lost personal link | 3-5 (personalSecretFor), 6-8 (orderForPicker), 9-11 (lost-link, link-lookup, link-page, link-security, race), 12-14, 15 |
| US6.2 Get the organizer link back from the host computer | 3-5 (organizerSecret, isHostRequest), 6-8 (host-check, startup), 9-11 (host-page, guest-route), 15 |

## New wording for the owner to see

These texts have no mockup source (functional design rules.md):

- "That guest is no longer in the event. Reload the page to see who has joined."
- "Couldn't get the link. Try again."
- "No event has been set up yet." and "Create an event" (Q2)
- "Organizer link (keep this private): …", "On this computer you can also open http://127.0.0.1:<port>/organizer" and "No event is set up yet. Create one at …" (terminal, Q3)
- "Back to the organizer page" (no-script link page)

And one visible change from the mockup: the hosting-computer page is a short page with the organizer link, not the full organizer page with a notice (Q1).

## Testing Contract

```json
{
  "version": 1,
  "methodology": "tdd",
  "source": "team",
  "ordering": "For each requirement, write a failing test first, then write the code that makes it pass, then run the whole suite and keep it green.",
  "scope": "mvp",
  "test_strategy": "standard",
  "project_type": "greenfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "We write tests before the code and keep every existing test green.\n\n- **Methodology**: tdd\n- **Methodology evidence**: The owner chose test-first in the interview (Q4),\n  confirming the practice carried over from the previous project (C3, C4)\n  over the framework default of test-after.\n- **Ordering**: For each requirement, write a failing test first, then write the code that makes it pass, then run the whole suite and keep it green.\n- **Per requirement**: We add or update a test for each requirement that is\n  added or changed. We change an existing test only when its requirement\n  changed. (Q4)\n- **Coverage floor**: At least 80% line coverage. The coverage tool is a new\n  tool and is added only after the owner says yes. (Q5)\n- **Where tests run**: The full suite runs locally as part of the done-check\n  before every merge into `master`. A free CI service is considered at the CI\n  stage. (Q6)\n- **Testability**: Pure logic is kept apart from page code. Randomness is\n  passed in, not created inside the logic, so tests can fix it. This is how the\n  Secret Santa draw gets tested.\n- **Test tooling**: Chosen once the stack is known, and only after the owner\n  says yes."
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Meet an 80% line-coverage floor.",
      "Run the selected tests in CI before merge."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "tdd",
    "runner_step": "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - Red: write the failing tests and record the failing command output.",
      "Data model / database behavior - Green: implement only enough behavior to pass.",
      "Data model / database behavior - Refactor: improve the implementation while tests stay green.",
      "Repository / data access - Red: write the failing tests and record the failing command output.",
      "Repository / data access - Green: implement only enough behavior to pass.",
      "Repository / data access - Refactor: improve the implementation while tests stay green.",
      "Business logic - Red: write the failing tests and record the failing command output.",
      "Business logic - Green: implement only enough behavior to pass.",
      "Business logic - Refactor: improve the implementation while tests stay green.",
      "API / endpoint - Red: write the failing tests and record the failing command output.",
      "API / endpoint - Green: implement only enough behavior to pass.",
      "API / endpoint - Refactor: improve the implementation while tests stay green.",
      "Frontend behavior - Red: write the failing tests and record the failing command output.",
      "Frontend behavior - Green: implement only enough behavior to pass.",
      "Frontend behavior - Refactor: improve the implementation while tests stay green.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:be06fcf6f3f5168d839b4fe83816bb6c9db4f069aca95d0adac71d8a92f089b0",
  "contract_sha256": "sha256:dc48b75edba8663096a32ef3d9993420f7fcf22ca5f461899dd54c66cbfd16aa"
}
```
