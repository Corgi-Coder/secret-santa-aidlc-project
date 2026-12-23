# Code Generation Plan: U2 Event setup

## Summary

- Builds: the organizer's setup tools on top of the skeleton: one-event start page, gift expectations autosave, the question editor, who has joined, take part and joining as the organizer, delete event with backup cleanup, and the locked view after the draw; no new tools or packages
- Touches: `src/blocks/` (event, guests, draw, access), `src/logic/` (new names.js, questions.js; validate.js), `src/pages/` (organizer.js, routes.js, create-event.js; new event-exists.js, organizer-join.js, delete-event.js, deleted.js), `src/store.js`, `src/server.js`, new `src/backup-clean.js`, `public/site.js`, `public/site.css`, `test/u2/`, and one U1 test whose requirement changed
- Tests: about 70 node:test tests: unit tests for logic, store and blocks; request tests over real HTTP for every new address; script tests with a fake document; one end-to-end organizer test

Inputs: `construction/u2-event-setup/functional-design/` (functional-spec.md, rules.md, entities.md), `nfr-requirements/` (all), `nfr-design/` (all), `inception/contract-design/contract-summary.md`, `inception/domain-design/components.md`, `inception/units-generation/unit-of-work.md`, `inception/requirements-analysis/requirements.md`, `inception/refined-mockups/mockups.md` (exact wording: S2, S8, C-01, C-03, C-04, C-08). Infrastructure Design was skipped for U2 (no infrastructure change). Stories: US1.3, US1.4, US1.5, US1.6, US1.7, US6.3 and U2's share of US4.4.

Method: TDD, per the Testing Contract. For each layer: Red (write the failing tests and record the failing output of the unit-scoped command), Green (just enough code), Refactor (tests stay green), then the whole suite stays green. Code style: 2 spaces, LF, single quotes, semicolons, camelCase, UPPER_SNAKE constants, kebab-case CSS classes and `data-testid` values, requirement and rule IDs in comments. No packages: only `node:` modules and built-ins such as `Intl.Collator`.

Data model: no table, column, index or constraint is added or changed. U2 reads and writes the tables U1 created (`event.gift_expectations`, `event.organizer_takes_part`, `question.*`, `guest.is_organizer`, `answer`, `match`, `link_secret`). The store gains `PRAGMA secure_delete = ON` and a `compact()` function (U2 nfr-design reliability-design.md), neither of which changes the schema.

## Steps

### Setup

- [x] **Step 1: Project structure.** Create `test/u2/` and the new empty modules named in Touches. `package.json` gets a `test:u2` script (`node --test "test/u2/**/*.test.js"`); no dependency added. (NFR13.1)
- [x] **Step 2: Test runner.** `test/u2/helpers.js` re-exports U1's `startTestApp`, `fixedRandom` and `seedQuestions`, and adds `seedGuests(store, list)`, `organizerUrl(app)`, `saveJson(url, method, body, headers)` (sends `Sec-Fetch-Site: same-origin` and `Origin: null` like a browser under `no-referrer`) and a backup-folder option for `startTestApp`. A smoke test `test/u2/runner.test.js` proves the unit-scoped command runs. Record the command in `unit-test-instructions.md`. (NFR12.1)

### Data model / database behavior (Store)

- [x] **Step 3: Red.** `test/u2/store-compact.test.js`: `secure_delete` reads 1 after `openStore`; `compact()` runs `VACUUM` then `wal_checkpoint(TRUNCATE)` outside a transaction and leaves the `-wal` file at 0 bytes; a store stub whose checkpoint returns `busy = 1`, or `log ≠ checkpointed`, makes `compact()` report a failure; `VACUUM` throwing is reported the same way; deleting rows then compacting leaves none of the seeded strings in the raw bytes of the database, `-wal` and `-shm` files. Record the failing output. (NFR8.1, reliability-design.md)
- [x] **Step 4: Green.** `src/store.js`: `PRAGMA secure_delete = ON` at open; `compact()` returning `{ ok, step, error }`.
- [x] **Step 5: Refactor** while green; run the whole suite.

### Repository / data access (blocks; C2 functions)

- [x] **Step 6: Red.** Block tests:
  - `test/u2/event-block.test.js`: `setGiftExpectations` trims and stores up to 2,000 code points and refuses 2,001 (BR1.2); `addQuestion` stores at highest position + 1, refuses at 20 with reason `full` and the limit message, refuses empty or over 200 (BR2.1); `updateQuestion` changes wording or the required flag and keeps the questionId, refuses empty with "Not saved: a question needs some wording.", answers `not-found` for an unknown id (BR2.2); `deleteQuestion` removes it and the other positions stay (BR2.3); `setTakingPart` stores the choice; every one of these refuses `not-allowed` `drawn` after `lock()` and stores nothing (BR6.1); `createEvent` refuses `event-exists` while an event exists (BR1.1); `deleteEvent` removes questions then the event.
  - `test/u2/guests-block.test.js`: `listNames` returns only `{ name, joinedAt }` (NFR1.1); `removeAnswersFor(questionId)` removes that question's answers only; `organizerGuest()` returns the guest with `is_organizer` or none; `join(..., { asOrganizer: true })` sets `is_organizer` and a second organizer join is refused; `unansweredRequired(guestId)` lists required questions with no or empty answer in position order, including one added or switched to Required after the join (BR2.4); `clearAll` removes answers then guests.
  - `test/u2/draw-access-clear.test.js`: `draw.clearAll` removes matches; `access.clearAll` removes organizer, guest and removed-marker secrets, after which `resolve` answers none for every old secret (AC6.3.3).
  Record the failing output.
- [x] **Step 7: Green.** Extend `src/blocks/event.js`, `guests.js`, `draw.js`, `access.js` with the functions above; the C2 note for `unansweredRequired` moves from U3 to U2 (functional design BR2.4).
- [x] **Step 8: Refactor** while green; run the whole suite.

### Business logic (pure; NFR12.2)

- [x] **Step 9: Red.** Pure-function tests:
  - `test/u2/names.test.js`: `orderNames(guests, collator)` sorts ignoring case and accents ("Émile" with "Emile", "ana" with "Ana"), equal names by join time, empty list gives an empty list (BR3.1, Q1).
  - `test/u2/questions.test.js`: `unansweredRequiredFrom(questions, answers)` (BR2.4); `takePartStatus(choice, joined, drawn)` gives "You have joined.", "You haven't joined yet." with the join link, nothing for No, and after the draw "You joined and are in the draw." or "You're not in the draw." (BR4.3); `nextPosition(questions)` (BR2.1).
  - `test/u2/validate-u2.test.js`: expectations up to 2,000 and question wording 1-200 counted in code points after trimming, with an emoji-length case and the exact messages (NFR9.1).
  - `test/u2/backup-clean.test.js`: removes only names matching `^santa-\d{8}-\d{6}\.db$` and leaves `notes.txt`; a missing folder is nothing to remove; a file that cannot be removed is returned by name and the rest are still removed (NFR7.4, NFR7.5).
  Record the failing output.
- [x] **Step 10: Green.** `src/logic/names.js`, `src/logic/questions.js`, the new limits in `src/logic/validate.js`, `src/backup-clean.js` (pattern built from `backup.js`'s name format).
- [x] **Step 11: Refactor** while green; run the whole suite.

### API / endpoint (server shell and pages over real HTTP)

- [x] **Step 12: Red.** Request tests with `fetch` against `startTestApp()`:
  - `test/u2/start-page.test.js` (US1.3): with no event, S1; with an event, S8 with "An event is already set up" and no form; `POST /events` while one exists gives 409 with S8 (BR1.1). U1's `test/u1/create-event.test.js` second-event case is updated to expect S8, because its requirement (FR1.3 wording, BR1.1) changed.
  - `test/u2/expectations.test.js` (US1.4): PATCH saves and the event page shows the new text; 2,001 code points → 400 with the message and the stored text kept; after the draw → 409 `drawn` (AC1.4.1, AC1.4.2).
  - `test/u2/questions-api.test.js` (US1.5): add Required → appears on S2 and on the join form without "(optional)"; edit wording keeps a guest's answer; delete removes the answer; the 21st add → 409 with the limit message; two adds racing at 19 leave 20; edit of a deleted question → 404; a guest who joined before a new required question sees "Needs an answer" on their read-only entry (AC1.5.1-AC1.5.5, NFR9.2, NFR10.1).
  - `test/u2/who-joined.test.js` (US1.6): 4 guests → their names in order and "4 people"; 1 guest → "1 person"; none → "No one has joined yet. Share the event link."; S2 HTML holds no answer text, email or match, before and after the draw (AC1.6.1-AC1.6.3, NFR1.1).
  - `test/u2/take-part.test.js` (US1.7, ADR-006): Yes and not joined → "You haven't joined yet." with the organizer-mode join link; organizer-mode join → S4 and S2 then says "You have joined."; a second organizer join → back to S2; No after joining removes the entry, answers and personal link (the old link shows the removed page); joining through the public event link does not mark the organizer; after the draw the radios are gone and the joined-state text shows; PUT after the draw → 409 (AC1.7.1-AC1.7.3).
  - `test/u2/delete-event.test.js` (US6.3): confirmation page without scripts; delete removes every record, then S1 is offered and every old `/o/`, `/p/`, `/e/` link gives byte-identical S7a; a backup copy that cannot be removed (held open) → redirect to `/deleted/{token}` listing its name, the error log has the name, a changed token gives S7a, and the token gives S7a after 24 hours with the clock passed in; a compaction failure leaves the event deleted, logs one line, and the next start compacts; two deletes at once → the second gets S7a; seeded strings are not found in the database, `-wal` and `-shm` bytes afterwards (AC6.3.1-AC6.3.3, NFR8.1, NFR10.2).
  - `test/u2/organizer-security.test.js`: every U2 address with a personal secret, a wrong secret and none → identical not-found; every change with `Sec-Fetch-Site: cross-site` changes nothing, and with `same-origin` plus `Origin: null` is stored; JSON with another content type → 400; a 65 KB save → 400; CSP, nosniff, `no-store` and `no-referrer` on every new page and JSON answer, including `/deleted/`; `<b>x</b><script>alert(1)</script>` as a question and as expectations comes back as text on S2, S3, the entry page and S6 (NFR2.1-NFR2.6, NFR3.1).
  - `test/u2/performance.test.js`: with 20 guests and 20 questions, the 95th percentile of 100 S2 loads and 100 saves is under 1 second; the full delete with three backup copies is under 5 seconds (NFR6.1, NFR6.2).
  Record the failing output.
- [x] **Step 13: Green.** `src/server.js`: `organizerRoute` wrapper (secret guard, `Sec-Fetch-Site` check, JSON content-type check), `/deleted/` in the no-store and no-referrer path list, the leftover slot `{ token, fileNames, createdAt }`, compaction at every start before listening. `src/pages/`: `event-exists.js` (S8), `organizer.js` (Who has joined, take part, expectations, questions, after the party, scripts-off notice, locked view), `organizer-join.js`, `delete-event.js` (confirmation page and the delete handler: transaction in foreign-key order, then `compact()`, then `backup-clean`), `deleted.js`, the JSON handlers, and `routes.js` entries; each handler opens its own `inTransaction`. Exact mockup wording; `data-testid` on every control.
- [x] **Step 14: Refactor** while green; run the whole suite.

### Frontend behavior (`public/site.js`, `public/site.css`)

- [x] **Step 15: Red.** `test/u2/site-js-organizer.test.js` with U1's fake document: leaving a field shows "Saving…" then "Saved ✓" in the section's polite live region; an unchanged value sends nothing; a refusal shows the message and keeps the typed text; `drawn` reloads; a network failure shows "Not saved: something went wrong. Try again."; "+ Add a question" adds a row from the template and moves focus to it; an empty row is removed on leaving with no request; one save in flight per row, with a change during the add queued and sent as one edit after the questionId arrives; the Required/Optional choice saves on change; Delete opens the dialog with the wording set by `textContent` and the answers sentence only when answered; Cancel restores and sends nothing; choosing No after joining opens "Stop taking part?" and Cancel puts the radio back to Yes; dialogs return focus to the button that opened them (NFR4.1, NFR10.4). Record the failing output.
- [x] **Step 16: Green.** `public/site.js` organizer behaviour (exported functions plus the start-up hook; `textContent` only; native `<dialog>` with `showModal()`), `public/site.css` (question rows, long words wrap, single-column row under 480 px, status text with an icon, not colour alone; NFR5.1).
- [x] **Step 17: Refactor** while green; run the whole suite.

### End to end, environment and documentation

- [x] **Step 18: Red then Green: end-to-end organizer path.** `test/u2/organizer.e2e.test.js`: start `src/server.js` as a child process with temporary settings; create the event; save expectations; add two questions, one required; a guest joins; the organizer joins in organizer mode; delete a question; draw; S2 shows the locked view; delete the event; the start page offers S1.
- [x] **Step 19: Environment and full suite.** No new setting. Run the full suite with the 80% coverage floor.
- [x] **Step 20: Documentation and traceability.** IDs in code comments; `code-summary.md` (what changed, the new wording, how to try it by hand); `source-manifest.json`; `traceability.json`. `README.md` and the owner's other files are left as they are.

## Story to step map

| Story | Steps |
|-------|-------|
| US1.3 One event at a time | 6-8 (createEvent), 12-14 (start-page) |
| US1.4 Gift expectations | 6-8, 9-11 (validate), 12-14 (expectations), 15-17 |
| US1.5 Questions | 6-8, 9-11, 12-14 (questions-api), 15-17 |
| US1.6 Who has joined | 6-8 (listNames), 9-11 (names), 12-14 (who-joined) |
| US1.7 Take part | 6-8 (organizer join), 9-11 (takePartStatus), 12-14 (take-part), 15-17 |
| US6.3 Delete the event | 3-5 (compact), 6-8 (clearAll), 9-11 (backup-clean), 12-14 (delete-event), 18 |
| US4.4 (U2 share: locked expectations, questions, take part) | 6-8, 12-14 |

## New wording for the owner to see

These texts have no mockup source (functional design rules.md); they are shown to the owner with this plan:

- "Not saved: gift expectations can be up to 2,000 characters."
- "Not saved: a question needs some wording."
- "Not saved: something went wrong. Try again."
- "Turn on JavaScript in your browser to change these settings."
- "Join here so your organizer page knows it's you."
- "You joined and are in the draw." / "You're not in the draw." (after the draw, replacing the mockup's "You're taking part: Yes/No")
- "The event was deleted." / "These backup files couldn't be removed. Delete them by hand:"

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
