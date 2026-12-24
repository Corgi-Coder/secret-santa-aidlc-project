# Code Generation Plan: U5 Links and recovery

## Summary

**Revision 2 (2026-12-23), after the owner's by-hand check.** U5's first build (picker, host page, start-up lines, guest-route proof) is in place and its steps were done. This revision changes it as the owner asked (functional-design-questions.md Q4-Q7, and message 7ccfaf90 on the create link):

- **Builds:**
  - "Lost a link?" becomes a numbered list styled like "Questions for guests". Each row shows "name (email)", the guest's personal link already filled in, and Copy, with one warning above the list. The picker, its dialog, the JSON lookup and the no-script link page are removed, and so is the `crossSiteGet` route flag.
  - The organizer page updates itself every 10 seconds while it is visible: Who has joined, "Lost a link?" and the draw bar. Focus is kept, the questions editor and gift expectations are never touched, and the page reloads when the event is deleted or drawn.
  - A holiday theme in the style sheet only: deep red and pine green, a candy-stripe band on the header and cards, and a gift or snowflake mark before headings. Readable contrast, no new files.
  - Already built on this branch with tests first (see code-summary.md "Fixes from the owner's by-hand check"): the create form no longer wipes itself, and the host page and the start-up line point "Create an event" at this computer.
  - No new tools or packages.
- **Touches:**
  - Changed: `src/blocks/access.js`, `src/pages/organizer.js`, `src/pages/routes.js`, `src/server.js`, `public/site.js`, `public/site.css`.
  - Deleted: `src/pages/guest-link.js`, plus `test/u5/link-lookup.test.js`, `test/u5/link-page.test.js` and `test/u5/site-js-guest-link.test.js`, whose requirement was removed.
  - Rewritten, because their requirement changed: `test/u5/lost-link.test.js`, `test/u5/link-security.test.js`, `test/u5/lost-link-css.test.js`, `test/u5/read-only.test.js`, `test/u5/race.test.js`, `test/u5/faults.test.js` and `test/u5/performance.test.js`.
  - New tests: `test/u5/live-update.test.js`, `test/u5/site-js-live-update.test.js`, `test/u5/theme.test.js`.
- **Tests:** about 45 node:test tests:
  - unit tests for `liveGuestSecrets` and the pure `planLiveUpdate`;
  - request tests for the list, secrecy, the removed addresses, read-only use, races, faults and timing;
  - script tests with the fake document for the live update and Copy on swapped rows;
  - style-sheet tests for the theme's contrast, no animation and no outside files.

Inputs: `construction/u5-links-and-recovery/functional-design/` (functional-spec.md, rules.md BR1.1-BR6.1, entities.md, functional-design-questions.md Q1-Q7), `nfr-requirements/` (all), `nfr-design/` (all), `inception/contract-design/contract-summary.md`, `inception/units-generation/unit-of-work.md`, `inception/requirements-analysis/requirements.md`, `inception/refined-mockups/` (S2, C-02). Infrastructure Design was skipped for U5 (no infrastructure change). Stories: US6.1, US6.2, and US1.6 for the live Who has joined.

Method: TDD, per the Testing Contract. For each layer, write or change the failing tests and record the failing output of the unit-scoped command (Red), write just enough code (Green), and improve it while the tests stay green (Refactor). Then the whole suite stays green. Code style: 2 spaces, LF, single quotes, semicolons, camelCase, UPPER_SNAKE constants, kebab-case CSS classes and `data-testid` values, requirement and rule IDs in comments. No packages: only `node:` modules and built-ins.

Data model: no table, column, index or constraint is added or changed. U5 only reads `guest`, `event` and `link_secret`, so the data-model layer has no Red/Green steps of its own.

## Steps

### Setup

- [x] **Step 1: Project structure.** No new module. The files listed under Deleted are removed only in their Green steps, after the replacing tests fail. `package.json` keeps its `test:u5` script and no dependency. (NFR13.1)
- [x] **Step 2: Test runner.** `test/u5/helpers.js`:
  - drops `lookupUrl` and `linkPageUrl`;
  - adds `organizerHtml(app)`, which fetches S2 the way a browser does;
  - extends `countingStore(store)` to count `get` and `all` calls as well as `run` and `inTransaction`.

  `test/u5/runner.test.js` still proves `node --test "test/u5/**/*.test.js"` runs. (NFR12.1)

### Repository / data access (Access block)

- [x] **Step 3: Red.** `test/u5/access.test.js` adds tests for `liveGuestSecrets()`. It returns a Map of guestId to live secret for every joined guest. A withdrawn guest is absent, and after a rejoin the new secret is present and the old one is not. It returns an empty Map with no guests. (BR1.1, NFR6.2) Record the failing output.
- [x] **Step 4: Green.** `src/blocks/access.js`: `liveGuestSecrets()`, one `SELECT subject_id, secret FROM link_secret WHERE kind = 'guest'`.
- [x] **Step 5: Refactor** while green; run the whole suite.

### Business logic (pure; NFR12.2)

- [x] **Step 6: Red.** `test/u5/live-update.test.js` tests the pure `planLiveUpdate({ baseline, next, focusInside, dialogOpen, drawnNow })` exported from `public/site.js`. It returns, for each of `who-joined`, `lost-link` and `draw-bar`, one of `replace`, `skip` or `keep`, plus a `reload` flag:
  - An unchanged part is `keep`; a changed part is `replace`.
  - A changed `draw-bar` with focus inside it, or with its dialog open, is `skip`. A changed `lost-link` with focus inside it is still `replace`, because focus is restored.
  - A part missing from `next` is `keep`.
  - `next` showing the drawn bar while the page is not drawn gives `reload`.
  - (BR5.1, NFR9.1)

  Record the failing output.
- [x] **Step 7: Green.** `planLiveUpdate` in `public/site.js`, with no DOM access.
- [x] **Step 8: Refactor** while green; run the whole suite.

### API / endpoint (pages over real HTTP)

- [x] **Step 9: Red.** Request tests against `startTestApp()`:
  - `test/u5/lost-link.test.js` (rewritten; US6.1):
    - With no guests: "No one has joined yet." and no list.
    - With guests, the section shows:
      - the warning "Send each link only to that guest. If you open one yourself, you'll see who they're buying for.";
      - an `ol` `guest-link-list` of `guest-link-row` items, in picker order, the organizer's own entry included, each with `data-guest-id`;
      - in each row: the text "name (email)", a read-only field labelled "<name>'s personal link" holding `<base>/p/<live secret>`, and Copy, with test ids `guest-link-<n>` and `guest-link-<n>-copy`.
    - The same after the draw.
    - A withdrawn guest has no row and their old secret is absent from S2.
    - The section heading has `tabindex="-1"`.
    - Who has joined, "Lost a link?" and the draw bar carry `data-live-part` `who-joined`, `lost-link` and `draw-bar`, and the draw bar carries `data-draw-state` (`too-few`, `ready` or `locked`).
    - (BR1.1, BR1.4, BR5.1, AC6.1.1-AC6.1.3, NFR1.2, NFR4.1)
  - `test/u5/link-security.test.js` (rewritten):
    - S2 with a personal, removed or wrong secret gets the identical S7a with no link in it.
    - `GET /o/{s}/guests/{id}/link` and `GET /o/{s}/link?guest=` now answer S7a even with the organizer secret.
    - `GET /o/{s}` with `Sec-Fetch-Site: cross-site` still opens S2.
    - S2 has CSP, nosniff, `no-store` and `no-referrer`.
    - A guest named `<b>x</b><script>alert(1)</script>` with an email containing `&` shows as text.
    - After a draw with 3 and with 20 distinct-named guests, S2 has no "buying for" or "→" next to a name, and is the same as a render that ignores the matches table, apart from the draw bar.
    - Refusals and 20 successful S2 reads write nothing to the error log.
    - (NFR1.1, NFR2.1, NFR2.2, NFR2.6, NFR3.1, NFR11.1)
  - `test/u5/read-only.test.js` (rewritten): with `countingStore`, 20 S2 loads and 20 `/organizer` loads make zero `run` and `inTransaction` calls, and rendering S2 with 20 guests makes exactly two store reads for the list. (NFR7.2, NFR6.2)
  - `test/u5/race.test.js` (rewritten): a withdrawal and an S2 load sent together 20 times show the guest with a live link or not at all, never a removed secret. A draw and an S2 load together show one whole bar state and the same link list. (NFR10.1, NFR10.2)
  - `test/u5/faults.test.js` (rewritten): a store whose `all` throws for the `link_secret` read on S2, and whose `get` throws for the `event` read on the host page. Each writes exactly one error-log line with `***` for any secret and answers the fault page with status 500. (NFR11.3)
  - `test/u5/performance.test.js` (rewritten): with 20 guests and 20 questions, 20 runs each of S2 and the host page, each under 1 second. (NFR6.1)
  - Earlier tests whose requirement changed: none outside U5. `test/u2/who-joined.test.js` is checked unchanged; Who has joined keeps its content and gains only the `data-live-part` attribute on its wrapper.

  Record the failing output.
- [x] **Step 10: Green.**
  - `src/pages/routes.js`: delete the two lookup routes and their handlers. S2's handler builds `linkRows` from `guests.listGuests()`, `orderForPicker` and `access.liveGuestSecrets()`, in one synchronous turn with no `await`.
  - `src/pages/organizer.js`:
    - the new "Lost a link?" section;
    - `data-live-part` wrappers on the three parts;
    - `data-draw-state` on the draw bar;
    - remove the picker form, the alert region and the guest-link dialog.
  - Delete `src/pages/guest-link.js`.
  - `src/server.js`: `organizerRoute` checks cross-site only when the method is not GET; remove `crossSiteGet`.
- [x] **Step 11: Refactor** while green; run the whole suite.

### Frontend behavior (`public/site.js`, `public/site.css`)

- [x] **Step 12: Red.**
  - `test/u5/site-js-live-update.test.js`, with the fake document U2 built extended with `visibilityState`, a fake clock and a fake parser:
    - No request while hidden, one on becoming visible, then one per 10 s, and never two at once.
    - A check that takes longer than 8 s is aborted, and the next is still scheduled.
    - A 404 calls `reload`. A 500, a thrown fetch, or an answer with no parts changes nothing.
    - A changed "Lost a link?" is swapped in. Its new Copy buttons work, and an old button is not wired twice.
    - Focus on guest B's Copy is restored to guest B's new Copy. If B's row is gone, focus moves to the section heading.
    - A changed draw bar is swapped and its new Start the draw opens its dialog. While the dialog is open the bar is not swapped.
    - A drawn answer reloads the page.
    - The questions and gift-expectations sections are never touched.
    - A guest name with HTML stays text.
    - The fetch is same-origin, `no-store` and `credentials: 'same-origin'`.
    - (BR5.1, NFR3.1, NFR4.1, NFR6.2, NFR9.1, NFR11.3)
  - `test/u5/theme.test.js` reads `public/site.css`:
    - Each contrast pair named in performance-design.md reaches its ratio: 4.5:1 for text, 3:1 for the stripe and focus.
    - There is no `url(`, `@import`, `@keyframes` or `animation`, and no `transition` beyond those already there.
    - The `h1::before` and section `h2::before` marks use `/ ""` alternative text.
    - Cards have the stripe as a background layer and keep their `border-radius`.
    - The CSP header on a page is unchanged.
    - (BR6.1, NFR4.1, NFR4.2)
  - `test/u5/lost-link-css.test.js` (rewritten): `.lost-link-row` is gone and `.guest-link-list` rows have no fixed width wider than 320 px. (NFR5.1)
  - Delete `test/u5/site-js-guest-link.test.js` (requirement removed).

  Record the failing output.
- [x] **Step 13: Green.**
  - `public/site.js`:
    - remove `wireGuestLink`;
    - add `planLiveUpdate` and `wireLiveUpdate(doc, net, clock)`;
    - factor `wireCopyButtons(root, clipboard)` out of `start()`;
    - let `wireDraw` take a root;
    - `start()` takes the baselines before any other wiring, and passes `DOMParser`, `setTimeout`, `clearTimeout` and `AbortController` in.
  - `public/site.css`: remove `.lost-link-row`, add `.guest-link-list` and `.lost-link-warning`, and add the theme.
- [x] **Step 14: Refactor** while green; run the whole suite.

### Environment, end to end and documentation

- [x] **Step 15: End to end.** `test/u5/startup.e2e.test.js` step 4 changes from the lookup to S2: the guest's row link opens their entry. (BR1.1)
- [x] **Step 16: Environment and full suite.** No new setting. Run the full suite with the 80% coverage floor.
- [x] **Step 17: Documentation and traceability.**
  - Update `source-manifest.json` and `traceability.json`.
  - `code-summary.md` gains a "Revision 2" section covering what changed, the removed addresses, the tests deleted or rewritten and why, the new wording, and the by-hand steps.
  - Update the by-hand steps in `unit-test-instructions.md`.

## Story to step map

| Story | Steps |
|-------|-------|
| US6.1 Re-share a lost personal link | 3-5 (liveGuestSecrets), 9-11 (lost-link, link-security, race), 12-14 (Copy on swapped rows), 15 |
| US1.6 See who has joined (kept current) | 6-8 (planLiveUpdate), 9-11 (data-live-part), 12-14 (live update) |
| US6.2 Get the organizer link back from the host computer | Unchanged from the first build; host-page and start-up tests stay green |
| Holiday theme (owner Q6) | 12-14 (theme.test.js, site.css) |

## New wording for the owner to see

- "Send each link only to that guest. If you open one yourself, you'll see who they're buying for." (above the list, Q5)
- Each row's field label: "<name>'s personal link"
- Removed: "That guest is no longer in the event. Reload the page to see who has joined.", "Couldn't get the link. Try again.", "Back to the organizer page", and the "Guest" picker label.

Visible changes from the mockups: the numbered list replaces the picker and dialog (Q5), S2 updates itself (Q4), and the colors and trim are festive (Q6).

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
