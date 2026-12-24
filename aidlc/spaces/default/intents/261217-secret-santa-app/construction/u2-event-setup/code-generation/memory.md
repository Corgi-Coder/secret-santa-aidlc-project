<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

- 2026-12-22T00:00:00Z — Baseline before any U2 edit: `node --test "test/**/*.test.js"` 129 tests, 129 pass, 0 fail.
- 2026-12-22T00:00:00Z — Step 3 Red: `node --test "test/u2/**/*.test.js"` -> tests 3, pass 2, fail 1: "SyntaxError: The requested module '../../src/store.js' does not provide an export named 'runCompaction'" (store-compact.test.js).
- 2026-12-22T00:00:00Z — Step 6 Red: `node --test "test/u2/**/*.test.js"` -> tests 30, pass 11, fail 19: every new block test fails with "TypeError: blocks.event.setGiftExpectations is not a function" (and the same for addQuestion, updateQuestion, deleteQuestion, setTakingPart, deleteEvent, guests.listNames, removeAnswersFor, answeredQuestionIds, organizerGuest, unansweredRequired, clearAll, draw.clearAll, access.clearAll); only the existing createEvent event-exists check passes.
- 2026-12-22T00:00:00Z — Step 9 Red: `node --test "test/u2/**/*.test.js"` -> tests 34, pass 30, fail 4: each new file fails to load with "SyntaxError: The requested module ... does not provide an export named" 'BACKUP_NAME_PATTERN' (backup-clean.js), 'createNameCollator' (logic/names.js), 'MAX_QUESTIONS' (logic/questions.js), 'validateGiftExpectations' (logic/validate.js).
- 2026-12-22T00:00:00Z — Step 12 Red: `node --test "test/u2/**/*.test.js"` -> tests 101, pass 52, fail 49: every request test for start-page, expectations, questions-api, who-joined, take-part, delete-event, organizer-security and performance fails (404 S7a for the new addresses, S1 instead of S8, missing S2 sections, "Needs an answer" absent); the U1 second-event case was changed to expect S8 (BR1.1) and fails on the old message.

- 2026-12-22T00:00:00Z — Step 13 Green: U2 101/101 pass; `node --test "test/u1/create-event.test.js"` 6/6 pass; whole suite 230 tests, 229 pass, 1 fail: test/u1/draw.test.js:30 asserts S2 shows no guest names after the draw ("no names or pairings on S2"), which U2 BR3.1/NFR1.1 now require. Left unedited per the brief and reported to the orchestrator.
- 2026-12-22T00:00:00Z — Step 14 Refactor: `plural` moved into render.js; whole suite still 229/230 (only the draw.test.js:30 conflict).
- 2026-12-22T00:00:00Z — Step 15 Red: `node --test "test/u2/**/*.test.js"` -> tests 102, pass 101, fail 1: test/u2/site-js-organizer.test.js fails to load with "SyntaxError: The requested module '../../public/site.js' does not provide an export named 'startOrganizer'".
- 2026-12-22T00:00:00Z — Step 16 Green: site.js organizer behaviour and site.css; `node --test test/u2/site-js-organizer.test.js test/u1/site-js.test.js` -> 28/28 pass. Step 17: whole suite 250 tests, 249 pass, the one failure is still draw.test.js:30.
- 2026-12-22T00:00:00Z — Step 18: organizer.e2e.test.js first run failed only on the test's own pattern (the page correctly escapes the apostrophe as &#39;); with the pattern fixed it passes 1/1. No product code changed in this step, so it gave no product Red: the code it exercises was built in Steps 13 and 16.
- 2026-12-22T00:00:00Z — Step 19: coverage command -> tests 251, pass 250, fail 1 (draw.test.js:30); all files 98.07% lines, 94.36% branches, 98.47% functions; the 80% floor holds. The command exits 1 only because of that U1 test.
- 2026-12-22T00:00:00Z — Step 20: the traceability check found BR6.2 (scripts-off notice) and NFR7.1 (save, restart, read) built but untested; two tests were added to expectations.test.js after the code (test-after, passed on first run). Final: U2 124/124; full suite 253, 252 pass, 1 fail (draw.test.js:30); lines 98.07%.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
