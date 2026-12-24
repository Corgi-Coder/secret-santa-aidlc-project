# Code Generation Plan: U3 Joining and entries

## Summary

- Builds: everything a guest does before the draw beyond the basic join: the joined count, the full and closed states, duplicate email checks, the editable My entry page (S5) with autosave and a no-script "Save changes" button, withdrawing with confirmation, the "This entry was removed" page (S7b), and the refusals after the draw; no new tools or packages
- Touches: `src/server.js` (new `guestRoute` guard), `src/blocks/guests.js`, `src/logic/validate.js`, new `src/logic/entry.js`, `src/pages/` (event-page.js, routes.js; new entry-edit.js, withdraw.js, removed.js; the read-only entry.js is replaced), `public/site.js`, `public/site.css`, `test/u3/`, and three earlier tests whose requirement changed
- Tests: about 65 node:test tests: unit tests for the pure logic and the guests block; request tests over real HTTP for every U3 address; script tests with a fake document; one end-to-end guest test

Inputs: `construction/u3-joining-and-entries/functional-design/` (functional-spec.md, rules.md BR1.1-BR4.1, entities.md, functional-design-questions.md Q1-Q3), `nfr-requirements/` (all), `nfr-design/` (all), `inception/contract-design/contract-summary.md`, `inception/domain-design/components.md`, `inception/units-generation/unit-of-work.md`, `inception/requirements-analysis/requirements.md`, `inception/refined-mockups/mockups.md` (exact wording: S3, S5, S7b, C-04). Infrastructure Design was skipped for U3 (no infrastructure change). Stories: US2.1, US2.3, US2.5, US2.6, US3.1, US3.2 and U3's share of US4.4.

Method: TDD, per the Testing Contract. For each layer: Red (write the failing tests and record the failing output of the unit-scoped command), Green (just enough code), Refactor (tests stay green), then the whole suite stays green. Code style: 2 spaces, LF, single quotes, semicolons, camelCase, UPPER_SNAKE constants, kebab-case CSS classes and `data-testid` values, requirement and rule IDs in comments. No packages: only `node:` modules and built-ins.

Data model: no table, column, index or constraint is added or changed. U3 reads and writes the tables U1 created (`guest`, `answer`, `link_secret`, `event.organizer_takes_part`). Saving an answer to a question added after the guest joined uses the existing unique pair `answer(guest_id, question_id)` with `INSERT … ON CONFLICT … DO UPDATE` (reliability-design.md). The store's own behaviour does not change, so the data-model layer has no Red/Green steps of its own.

## Steps

### Setup

- [x] **Step 1: Project structure.** Create `test/u3/` and the new empty modules named in Touches. `package.json` gets a `test:u3` script (`node --test "test/u3/**/*.test.js"`); no dependency added. (NFR13.1)
- [x] **Step 2: Test runner.** `test/u3/helpers.js` re-exports U2's `startTestApp`, `seedGuests`, `saveJson` and `fixedRandom`, and adds `joinAs(app, { name, email, answers })` returning the personal path, `entryUrl(app, secret)` and `postForm(url, form, headers)` sending browser-like `Sec-Fetch-Site: same-origin` and `Origin: null`. A smoke test `test/u3/runner.test.js` proves the unit-scoped command runs. Record the command in `unit-test-instructions.md`. (NFR12.1)

### Repository / data access (guests block; C2 functions)

- [x] **Step 3: Red.** `test/u3/guests-block.test.js`:
  - `join` with 20 guests (organizer included) is refused `not-allowed` `full` with "This event is full (20 people)."; with 19 it is added; the checks run drawn, full, field rules, email taken, so a full event with bad fields answers `full` (BR1.3).
  - `join` refuses `" Sally@Example.com "` when `sally@example.com` joined, with the duplicate message (BR1.2).
  - `updateField(guestId, 'name' | 'email' | 'answer-{id}', value)`: trims and stores; refuses an empty name, a 61-code-point name, a bad email, a 255-character email, an empty required answer, a 1,001-code-point answer, each `invalid` with "Not saved: " plus the S3 message, and leaves the stored value; allows an empty optional answer; allows the guest's own email in another case; refuses another guest's email `not-allowed` `email-taken` with "Not saved: This email has already joined."; creates the answer for a question added after the join and replaces it on a second save, leaving one row; answers `not-found` for an unknown field or a deleted question; refuses `drawn` after `lock()` with "Not saved: The draw has started. Everything is locked." (BR2.2, BR2.3, BR2.5, NFR7.4).
  - `saveEntry(guestId, fields)`: saves each passing field and returns the refusals per field; nothing is saved after the draw (BR2.4).
  Record the failing output.
- [x] **Step 4: Green.** `src/blocks/guests.js`: the 20-person check in `join`; new `updateField` and `saveEntry`.
- [x] **Step 5: Refactor** while green; run the whole suite.

### Business logic (pure; NFR12.2)

- [x] **Step 6: Red.** `test/u3/entry-logic.test.js`: `joinedCountText(n)` gives "No one has joined yet.", "1 person has joined so far." and "6 people have joined so far." (BR1.1, Q3); `pickEntryFields(form, questions)` keeps only `name`, `email` and `answer-{id}` of current questions (NFR3.2); `validateField(field, value, question)` returns the stored value or the S3 message for each rule, counting code points after trimming, including a limit-length value of emoji (NFR9.1); `parseFieldName(field, questions)` answers `name`, `email`, `{ questionId }` or none for `answer-<b>`, `answer-` and unknown names. Record the failing output.
- [x] **Step 7: Green.** New `src/logic/entry.js`; `validateField` in `src/logic/validate.js`, shared by `validateJoinInput`.
- [x] **Step 8: Refactor** while green; run the whole suite.

### API / endpoint (server shell and pages over real HTTP)

- [x] **Step 9: Red.** Request tests with `fetch` against `startTestApp()`:
  - `test/u3/event-page.test.js` (US2.1, US2.5, US2.6): count wording for 0, 1 and 6 guests with no names, emails or answers in the HTML; with 20 guests, "This event is full (20 people)." and no form; after the draw, the closed message and no form (AC2.1.1, AC2.5.1, AC2.6.1, NFR1.1).
  - `test/u3/join-rules.test.js` (US2.3, US2.5, US2.6): duplicate email in other case and spacing → 409 with the message and every typed value kept; 19 joined → added; 20 joined → 409 full page; organizer-mode join when full → the message at the top of its page; join after the draw → 409 closed page (AC2.3.1, AC2.3.2, AC2.5.1, AC2.5.2, AC2.6.1, AC4.4.1).
  - `test/u3/entry-edit.test.js` (US3.1): S5 shows the heading, "Changes save as you go. The draw hasn't started yet.", the guest's values, "(optional)", "Needs an answer" on an unanswered required question, and the withdraw section, and no other guest's data; PATCH saves name, email and an answer → 200 `{ value }` and the change is on S5 and S6 later; each rule refusal → 400 with its message and the stored value kept; another guest's email → 409 `email-taken`; unknown field → 404; non-string value → 400; after the draw → 409 `drawn` and GET shows S6 (AC3.1.1-AC3.1.3, NFR1.2).
  - `test/u3/save-changes.test.js` (BR2.4, Q2): all fields pass → 200 S5 with "Your changes are saved."; one bad email and a good name → 400, the name saved, the typed email kept with its message and the summary; only email-taken → 409; after the draw → 409 with S6.
  - `test/u3/withdraw.test.js` (US3.2): the confirmation page with the C-04 text, a Withdraw button and a Cancel link back to S5; POST → 303 to `/p/{secret}`, which shows S7b with "This entry was removed.", "You withdrew from this event." and a link to `/e/{eventId}`; the count drops by one; the guest's answers and row are gone and the marker holds no personal data; a second POST → 303 to S7b; a later PATCH → 404; joining again with the same email → S4 with a new link and the old one still S7b; the organizer withdrawing sets take-part to No and S2 shows No; after the draw → 409 with S6 and nothing removed (AC3.2.1-AC3.2.4, BR3.2, BR3.4, NFR1.3, NFR8.1 with `compact()` then a byte search).
  - `test/u3/guest-security.test.js`: every U3 address with a wrong secret, the organizer's secret and none → identical not-found; every change with `Sec-Fetch-Site: cross-site` changes nothing, and with `same-origin` plus `Origin: null` is stored; PATCH with another content type → 400; a 65 KB save → 400; CSP, nosniff, `no-store` and `no-referrer` on every page and JSON answer; `<b>x</b><script>alert(1)</script>` as a name and an answer comes back as text on S5, in the C-04 text and on S2; refusals write nothing to the error log and a forced fault writes one line with `***` for the secret (NFR2.1-NFR2.5, NFR3.1, NFR11.1, NFR11.2).
  - `test/u3/simultaneous.test.js`: two joins at 19 → one added, one full; two joins with the same email → one; two guests saving the same new email → one; a save racing the draw → saved before or refused after, and S6 matches the stored entry; 20 saves at once all finish within 5 seconds (NFR10.1-NFR10.4, NFR6.3).
  - `test/u3/reliability.test.js`: a fault after the first delete in a withdrawal leaves guest, answers, live link and take-part as they were; a fault after the first field in "Save changes" saves none; a save then a restart keeps it (NFR7.1-NFR7.3).
  - `test/u3/performance.test.js`: with 19 guests and 20 questions, the 95th percentile of 100 of each of S3 and S5 loads, field saves, "Save changes", joins and withdrawals is under 1 second (NFR6.1).
  - Earlier tests whose requirement changed: `test/u1/personal-link.test.js` "read-only entry" case now expects the editable S5 (FR4.1 replaces U1's interim read-only page); `test/u2/take-part.test.js` old-link case now expects S7b instead of 404 (BR3.3); any U1 not-found case for a removed marker now expects S7b. Each change is listed in `code-summary.md`.
  Record the failing output.
- [x] **Step 10: Green.** `src/server.js`: `guestRoute` guard for routes marked `guest: true`, placed beside the organizer branch in `respondMain` (secret first; removed → S7b, 303 or 404 by method; `isCrossSiteFetch` for changes; JSON type and size checks; `readForm` for forms). `src/pages/`: `event-page.js` (count line, full state), `entry-edit.js` (S5 with autosave fields carrying `data-save-url`, the no-script "Save changes" form, the withdraw section), `withdraw.js` (confirmation page), `removed.js` (S7b), `routes.js` entries for `POST /p/{secret}`, `PATCH /p/{secret}/fields/{field}`, `GET` and `POST /p/{secret}/withdraw`; `guestFor` is removed in favour of the guard's `guestId`; each handler opens its own `inTransaction` and resolves the secret again inside it; the withdraw handler calls `guests.removeGuest` and, for the organizer's Guest, `event.setTakingPart(false)` in the same transaction. `entry.js` is removed. Exact mockup wording; `data-testid` on every control.
- [x] **Step 11: Refactor** while green; run the whole suite.

### Frontend behavior (`public/site.js`, `public/site.css`)

- [x] **Step 12: Red.** `test/u3/site-js-entry.test.js` with the fake document U2 built: on S5 the "Save changes" button is hidden; leaving a changed field shows "Saving…" then "Saved ✓" in that field's polite live region; an unchanged field sends nothing; a refusal shows "Not saved: …" and keeps the typed text; `drawn` and 404 reload the page; a network failure shows "Not saved: something went wrong. Try again."; one save per field in flight with a later change queued; "Withdraw from event" opens C-04 with the event name set by `textContent`, Cancel is focused first, Cancel or Escape sends nothing and returns focus to the button, Withdraw submits the form (NFR4.1, NFR3.1). Record the failing output.
- [x] **Step 13: Green.** `public/site.js`: `wireEntry` and `wireWithdraw` built on `saveChange`, `serialSaver` and `wireDialog`, hooked at start-up when S5 is present; `public/site.css`: the full message and S5 status lines reuse existing classes; long values wrap (NFR5.1).
- [x] **Step 14: Refactor** while green; run the whole suite.

### End to end, environment and documentation

- [x] **Step 15: Red then Green: end-to-end guest path.** `test/u3/guest.e2e.test.js`: start `src/server.js` as a child process with temporary settings; create the event with a required question; S3 says "No one has joined yet."; a guest joins; a second join with the same email in capitals is refused; the guest edits an answer on S5; withdraws; the old link shows S7b; joins again with a new link; two more join; the draw runs; the link shows S6 and a save is refused.
- [x] **Step 16: Environment and full suite.** No new setting. Run the full suite with the 80% coverage floor.
- [x] **Step 17: Documentation and traceability.** IDs in code comments; `code-summary.md` (what changed, the earlier tests changed and why, the new wording, how to try it by hand); `source-manifest.json`; `traceability.json`. `README.md` and the owner's other files are left as they are.

## Story to step map

| Story | Steps |
|-------|-------|
| US2.1 See the event before joining | 6-8 (joinedCountText), 9-11 (event-page), 15 |
| US2.3 Don't let me join twice | 3-5 (join), 9-11 (join-rules, simultaneous), 15 |
| US2.5 Event full | 3-5 (join), 9-11 (event-page, join-rules, simultaneous) |
| US2.6 Joining closes at the draw | 9-11 (event-page, join-rules), 15 |
| US3.1 Change my entry | 3-5 (updateField, saveEntry), 6-8, 9-11 (entry-edit, save-changes), 12-14, 15 |
| US3.2 Withdraw | 9-11 (withdraw), 12-14, 15 |
| US4.4 (U3 share: joining, editing, withdrawing locked) | 3-5, 9-11, 15 |

## New wording for the owner to see

These texts have no mockup source (functional design rules.md); the owner chose the count wording in Q3:

- "No one has joined yet." / "1 person has joined so far."
- "Save changes" (button, shown only with scripts off)
- "Your changes are saved." (after "Save changes" with every field saved)
- "Withdraw from <event name>?" as the title of the no-script withdraw confirmation page, with the C-04 body text
- "Not saved: The draw has started. Everything is locked." (a save refused after the draw, reusing U2's locked message)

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
