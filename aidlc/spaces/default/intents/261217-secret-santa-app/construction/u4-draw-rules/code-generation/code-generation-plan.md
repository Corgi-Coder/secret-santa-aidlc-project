# Code Generation Plan: U4 Draw rules

## Summary

- Builds: the rules around starting the draw: at least 3 people, the draw bar's three states, the "Start the draw?" confirmation (with a count of people missing a required answer) and its no-script page, running only once when two draws, or a draw and a join or withdrawal, happen together, the locked organizer view with no matches, and the draw bar's layout on short windows and at 200% zoom. It also fixes a gap from U1: the draw post now gets the same cross-site check as every other organizer change. No new tools or packages.
- Touches: new `src/logic/draw-rules.js`, `src/logic/questions.js`, `src/blocks/draw.js`, `src/blocks/guests.js`, `src/pages/organizer.js`, new `src/pages/draw-confirm.js`, `src/pages/render.js` (optional `mainClass`), `src/pages/routes.js`, `public/site.js`, `public/site.css`, `package.json` (`test:u4` script), new `test/u4/`, and one earlier test whose requirement changed (`test/u1/draw.test.js`, minimum 2 → 3)
- Tests: about 45 node:test tests: unit tests for the pure draw rules and the missing-answers count; request tests over real HTTP for both draw addresses, the bar, the dialog and the locked view; both-order tests for simultaneous actions; script tests with a fake document; one end-to-end organizer test

Inputs: `construction/u4-draw-rules/functional-design/` (functional-spec.md, rules.md BR1.1-BR4.1, entities.md, functional-design-questions.md Q1), `nfr-requirements/` (all), `nfr-design/` (all), `inception/contract-design/contract-summary.md`, `inception/units-generation/unit-of-work.md`, `inception/requirements-analysis/requirements.md`, `inception/refined-mockups/` (mockups.md S2 bar and "Start the draw?" dialog, interaction-spec.md C-07, accessibility-checklist.md A7, A11b). Infrastructure Design was skipped for U4 (no infrastructure change). Stories: US4.1, US4.2, US4.5 and U4's share of US4.4.

Method: TDD, per the Testing Contract. For each layer: Red (write the failing tests and record the failing output of the unit-scoped command), Green (just enough code), Refactor (tests stay green), then the whole suite stays green. Code style: 2 spaces, LF, single quotes, semicolons, camelCase, UPPER_SNAKE constants, kebab-case CSS classes and `data-testid` values, requirement and rule IDs in comments. No packages: only `node:` modules and built-ins.

Data model: no table, column, index or constraint is added or changed. U4 reads `guest`, `question`, `answer` and `event.status` and writes `match` through the existing `runDraw`, all in tables U1 created. The store's own behaviour does not change, so the data-model layer has no Red/Green steps of its own.

## Steps

### Setup

- [x] **Step 1: Project structure.** Create `test/u4/` and the new empty modules named in Touches. `package.json` gets a `test:u4` script (`node --test "test/u4/**/*.test.js"`); no dependency added. (NFR13.1)
- [x] **Step 2: Test runner.** `test/u4/helpers.js` re-exports U3's helpers (`startTestApp`, `seedGuests`, `saveJson`, `postForm`, `joinAs`, `fixedRandom`) and adds `drawUrl(app)`, `postDraw(app, headers)` (browser-like `Sec-Fetch-Site: same-origin`, `Origin: null`), `matchCount(app)` and `assertNoPairings(html, names)` (NFR1.1 check from security-design.md Pattern 3). A smoke test `test/u4/runner.test.js` proves the unit-scoped command runs. Record the command in `unit-test-instructions.md`. (NFR12.1)

### Repository / data access (draw and guests blocks)

- [x] **Step 3: Red.** `test/u4/draw-block.test.js` and `test/u4/guests-count.test.js`:
  - `runDraw` with 2 guests is refused `not-allowed` `too-few` with "At least 3 people must join first" and writes no match; with 3 it writes 3 matches and locks; a second `runDraw` is refused `already-drawn` and the matches are unchanged (BR1.1, BR3.1, AC4.1.1, AC4.1.2, AC4.5.1).
  - A fault after the first match insert leaves zero matches and status `open`; a second draw with the real function then succeeds (NFR7.2).
  - Matches survive closing and reopening the store (NFR7.1).
  - `guests.countMissingRequired()`: 0 with no required questions; counts a guest with no answer row, an empty answer and a spaces-only answer; does not count a guest who answered every required question; ignores optional questions; returns an integer only (BR2.2, NFR1.2, NFR6.2).
  Record the failing output.
- [x] **Step 4: Green.** `src/blocks/draw.js` takes the minimum and message from `draw-rules.js` (replacing U1's interim `MIN_PARTICIPANTS = 2` and its text); `src/blocks/guests.js` gains `countMissingRequired()` (one answers query, then the pure function).
- [x] **Step 5: Refactor** while green; run the whole suite.

### Business logic (pure; NFR12.2)

- [x] **Step 6: Red.** `test/u4/draw-rules.test.js`: `MIN_PARTICIPANTS` is 3; `drawBarState({ count, drawn })` gives `too-few` for 0-2, `ready` for 3-20, `locked` when drawn whatever the count; `readyText(n)` gives "<n> people are in."; `drawConfirmText(n)` gives the mockup's C-04 body; `missingAnswersText(k)` gives "" for 0, the one-person sentence for 1 and the "<k> people…" sentence for 2+; `countMissingRequiredFrom(guestIds, questions, answers)` in `src/logic/questions.js` agrees with `unansweredRequiredFrom` for each guest. Record the failing output.
- [x] **Step 7: Green.** New `src/logic/draw-rules.js`; `countMissingRequiredFrom` in `src/logic/questions.js`.
- [x] **Step 8: Refactor** while green; run the whole suite.

### API / endpoint (pages over real HTTP)

- [x] **Step 9: Red.** Request tests with `fetch` against `startTestApp()`:
  - `test/u4/draw-bar.test.js` (US4.1): with 0, 1 and 2 guests the bar shows "At least 3 people must join first" in a `role="status"` paragraph and a disabled Start the draw tied to it by `aria-describedby`, with no form; with 3 and with 20, "3 people are in." / "20 people are in." and a Start the draw link to `/o/{secret}/draw`; the bar is the last element of `<main>`, and `<main>` carries `page-main--draw-bar` (AC4.1.1, AC4.1.2, NFR4.1).
  - `test/u4/draw-confirm.test.js` (US4.2): S2 holds a "Start the draw?" dialog with the C-04 text, Cancel and Start the draw buttons, and a form posting to `/o/{secret}/draw`; with two guests missing a required answer the dialog and the no-script page say "2 people haven't answered every required question. Their givers will see (No answer).", with one the singular sentence, with none no such line, and never a name; `GET /o/{secret}/draw` shows the confirmation page with a submit button and a Cancel link to S2, shows S2 too-few with 2 people, shows the locked S2 when drawn, and never draws (AC4.2.1, AC4.2.2, BR2.2, BR2.3, NFR1.2).
  - `test/u4/draw-run.test.js` (US4.5, US4.4): a draw with 3 people → 303 to S2, then S2 shows "The draw has started. Everything is locked." and no button; a second draw → 409 with the locked S2 and the match count unchanged; with 2 people → 409 with the too-few text and no matches; a draw post with extra fields behaves as an empty one; after the draw, S2 for 3 and for 20 people passes `assertNoPairings` (AC4.4.1, AC4.4.2, AC4.5.1, NFR1.1, NFR9.1).
  - `test/u4/draw-security.test.js`: both draw addresses with a personal secret, a wrong secret and none → the identical S7a and no match; `POST /o/{secret}/draw` with `Sec-Fetch-Site: cross-site` → 404 and no match (the U1 gap), with `same-origin` plus `Origin: null` → drawn; headers on both (CSP, nosniff, `no-store`, `no-referrer`); a 65 KB draw post → refused; an event named `<b>x</b><script>alert(1)</script>` shows as text in the bar, the dialog and the confirmation page; refusals write nothing to the error log; a forced fault writes exactly one `log.error` line with `***` for the secret and leaves no match (NFR2.1-NFR2.3, NFR3.1, NFR11.1, NFR11.2).
  - `test/u4/simultaneous.test.js`: both orders, without timing, for draw/draw, join/draw and withdraw/draw with 3 and 4 people, checking match rows equal guests or no matches; then each pair 20 times with `Promise.all` over HTTP on fresh databases, each outcome matching one of the two orders (NFR10.1-NFR10.3, AC4.5.2).
  - `test/u4/performance.test.js`: with 20 guests and 20 questions, 100 S2 loads and 100 confirmation-page loads with the 95th percentile under 1 second, and 20 draws on fresh databases each under 1 second (NFR6.1).
  - Earlier test whose requirement changed: `test/u1/draw.test.js` too-few case now uses 2 guests and expects "At least 3 people must join first" (BR1.1 replaces U1's interim minimum of 2). Listed in `code-summary.md`.
  Record the failing output.
- [x] **Step 10: Green.** `src/pages/routes.js`: `POST /o/:secret/draw` gains `organizer: true, body: 'form'` and drops its own secret lookup; new `GET /o/:secret/draw` (`organizer: true, body: 'none'`) inside `store.inTransaction` choosing the confirmation page, S2 too-few or the locked S2; the organizer page gets n and k. `src/pages/organizer.js`: the bar's three states with `role="status"` and `aria-describedby`, the "Start the draw?" dialog with the warning line, `mainClass: 'page-main--draw-bar'`. New `src/pages/draw-confirm.js` (built like `delete-event.js`, receiving only the event name, n and k). `src/pages/render.js`: `layout()` takes an optional `mainClass`. Exact mockup wording; `data-testid` on every control.
- [x] **Step 11: Refactor** while green; run the whole suite.

### Frontend behavior (`public/site.js`, `public/site.css`)

- [x] **Step 12: Red.** `test/u4/site-js-draw.test.js` with the fake document U2 built: a click on the Start the draw link is prevented and opens the dialog; Cancel or Escape closes it, sends nothing and returns focus to Start the draw; the dialog's Start the draw submits the form; with the too-few or locked bar nothing is wired (AC4.2.2, AC4.2.3, NFR4.1). `test/u4/draw-bar-css.test.js` reads `public/site.css` and checks the bar is fixed only inside `@media (min-height: 480px)`, with a `z-index`, `padding-bottom` on `.page-main--draw-bar` and `scroll-padding-bottom`, and stacks under `max-width: 767px` (NFR5.1). Record the failing output.
- [x] **Step 13: Green.** `public/site.js`: `wireDraw` built on `wireDialog`, hooked at start-up when the draw dialog is present (as `wireDeleteEvent`). `public/site.css`: the bar rules from performance-design.md Layout.
- [x] **Step 14: Refactor** while green; run the whole suite.

### End to end, environment and documentation

- [x] **Step 15: Red then Green: end-to-end organizer path.** `test/u4/draw.e2e.test.js`: start `src/server.js` as a child process with temporary settings; create the event with a required question; two guests join and the bar says "At least 3 people must join first"; the organizer adds a later required question and a third guest joins without answering it; the bar says "3 people are in."; the confirmation page names 1 person missing an answer; the draw runs; S2 is locked with no matches; a second draw and a late join are refused; each guest's link shows their match, with "(No answer)" where it applies.
- [x] **Step 16: Environment and full suite.** No new setting. Run the full suite with the 80% coverage floor.
- [x] **Step 17: Documentation and traceability.** IDs in code comments; `code-summary.md` (what changed, the U1 cross-site fix, the earlier test changed and why, the new wording, a "By-hand checks" section for the owner to fill in, how to try it by hand); `source-manifest.json`; `traceability.json`. `README.md` and the owner's other files are left as they are.

## Story to step map

| Story | Steps |
|-------|-------|
| US4.1 Start only with enough people | 3-5 (runDraw too-few), 6-8 (drawBarState), 9-11 (draw-bar, draw-run), 15 |
| US4.2 Confirm before starting | 6-8 (texts), 9-11 (draw-confirm), 12-14, 15 |
| US4.4 (U4 share: drawing again refused; locked view without matches) | 3-5, 9-11 (draw-run), 15 |
| US4.5 The draw runs only once | 3-5, 9-11 (draw-run, simultaneous), 15 |

## New wording for the owner to see

These texts have no mockup source (functional design rules.md); the owner chose to warn in Q1:

- "1 person hasn't answered every required question. Their giver will see (No answer)."
- "<k> people haven't answered every required question. Their givers will see (No answer)."
- "Start the draw?" as the title of the no-script confirmation page, with the dialog's text

And one visible change to existing wording: the too-few text becomes "At least 3 people must join first" (from the mockup, replacing U1's interim "At least 2 people must join first.").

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
