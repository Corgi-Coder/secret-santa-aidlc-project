# Code Summary: u3-joining-and-entries

U3 covers what a guest can do before the draw, beyond the basic join:

- the joined count on the event page (S3), and its full and closed states;
- the duplicate-email check, which ignores letter case and spaces;
- the editable My entry page (S5), which saves each field as it is left and also has a "Save changes" form for browsers without scripts;
- withdrawing, through the C-04 dialog or a confirmation page without scripts;
- the "This entry was removed." page (S7b) that a withdrawn link shows.

It was built test-first in the order of the approved plan (Steps 1-17). The failing runs are recorded in this stage's `memory.md`, under "Red runs".

## Files

Created:

- `src/logic/entry.js`: pure logic.
  - `joinedCountText`: the count wording (Q3).
  - `parseFieldName`: matches a field name against the fixed names and the current question ids (NFR3.2).
  - `pickEntryFields`: keeps only the known fields of a "Save changes" post.
- `src/pages/entry-edit.js`: S5.
  - Each field has its own save address (`data-save-url`) and its own polite status line.
  - A required question with no answer shows "Needs an answer" (U2 BR2.4).
  - Also on the page: the no-script "Save changes" form, the "Can't take part?" section and the C-04 dialog markup.
- `src/pages/withdraw.js`: the no-script withdraw confirmation page.
- `src/pages/removed.js`: S7b.
- `test/u3/`: `helpers.js` and 14 test files (listed under Tests).

Modified:

- `src/server.js`: the new `guestRoute` guard for every `/p/` route.
  - It resolves the personal secret first. A removed marker never reaches a handler: a page request gets S7b, a form post a 303 redirect to S7b, and a field save a JSON not-found.
  - It then runs the Sec-Fetch-Site check on changes, then reads the body.
  - The 64 KB body reading is now shared with `organizerRoute` (`handleWithBody`).
- `src/blocks/guests.js`:
  - `MAX_GUESTS` (20) and the full refusal, checked inside the join transaction.
  - `countGuests`.
  - `updateField` and `saveEntry`, with the "Not saved:" messages. The email-taken check runs in the same transaction as the update.
  - Answers are written with `INSERT ... ON CONFLICT DO UPDATE` (NFR7.4).
- `src/logic/validate.js`: `validateField`, the single per-field rule. Join, field save and "Save changes" all use it (NFR9.1). The join messages are unchanged.
- `src/pages/routes.js`:
  - S3 now has the count line and the full state.
  - The organizer-mode join shows the full state.
  - New routes: `POST /p/{secret}`, `PATCH /p/{secret}/fields/{field}`, and `GET` and `POST /p/{secret}/withdraw`. `GET /p/{secret}` now shows S5. Every `/p/` route is marked `guest: true`.
  - `guestFor` was removed.
  - Handlers that read a body resolve the secret again inside their transaction (NFR10.4).
  - When the organizer withdraws their own entry, take-part switches to No in the same transaction (Q1, BR3.2).
- `src/pages/event-page.js`: the `joinedCount` line and the `full` state.
- `src/pages/organizer-join.js`: passes `full` through.
- `src/pages/organizer-saves.js`: `refusal` is exported, so field saves answer with the same JSON error shapes as organizer saves.
- `public/site.js`: `startEntry(doc, net)`, called from `start()`. It wires two things:
  - autosave on S5, which hides "Save changes";
  - the withdraw dialog.

  Both reuse U2's `saveChange`, `serialSaver` and `wireDialog`.
- `public/site.css`: long values wrap in S5 fields (`overflow-wrap: anywhere`), and the count line is bold.
- `package.json`: a `test:u3` script. No dependency was added.

Deleted:

- `src/pages/entry.js`: U1's interim read-only entry page, replaced by S5.

## Key decisions

- **Field names are matched, never used directly.** `parseFieldName` matches a field name in a URL or form against `name`, `email` and `answer-{id}` for current questions only. Anything else is not-found (NFR3.2). The SQL uses parameters only.
- **One rule set.** `validateField` returns the S3 "Error: ..." message. Field saves turn it into "Not saved: ...", so the join and edit wording stay in step.
- **Save changes without scripts (Q2).** Each field that passes is saved, in one transaction. Refused fields come back with what was typed, their message and the error summary.
  - The answer is 400, or 409 when every refusal is "email already joined".
  - After the draw the answer is 409 and shows S6.
- **Withdraw.** Removing the guest, their answers and their live link, and (for the organizer) the take-part switch, happen in one transaction (NFR7.2). Pressing Withdraw again on a removed link redirects to S7b.
- **Autosave triggers on `blur`, not `change`.** A save is sent only when the value differs from the last saved one. This matches U2's organizer autosave. The design text mentions the `change` event, but the behaviour is the same: a field saves when it is left and changed.
- **Withdraw dialog buttons.** The dialog's Withdraw button is `type="button"` and the script calls `form.submit()`. This keeps Cancel and Escape free of any submit path.
- **Interim field check in Step 4.** The guests block needed field validation before `validateField` existed (Step 7). A temporary local check built on `validateJoinInput` was used. The Step 8 refactor replaced it with `validateField` and `parseFieldName`.

## Tests

- **U3:** 80 tests in 14 files.

  | File | Tests |
  |---|---|
  | `runner.test.js` | 1 |
  | `guests-block.test.js` | 13 |
  | `entry-logic.test.js` | 8 |
  | `event-page.test.js` | 5 |
  | `join-rules.test.js` | 4 |
  | `entry-edit.test.js` | 7 |
  | `save-changes.test.js` | 5 |
  | `withdraw.test.js` | 7 |
  | `guest-security.test.js` | 6 |
  | `simultaneous.test.js` | 5 |
  | `reliability.test.js` | 3 |
  | `performance.test.js` | 3 |
  | `site-js-entry.test.js` | 12 |
  | `guest.e2e.test.js` | 1 |

- **Whole suite:** 333 tests, 333 pass, 0 fail (253 before U3).
- **Coverage**, from `node --test --experimental-test-coverage --test-coverage-lines=80 --test-coverage-exclude="test/**" "test/**/*.test.js"` (exit code 0):
  - all files: 98.10% lines, 94.65% branches, 98.66% functions;
  - new U3 modules: `entry.js`, `entry-edit.js`, `withdraw.js` and `removed.js` are at 100% lines;
  - `guests.js` 99.21%, `routes.js` 96.37%, `server.js` 97.98%, `site.js` 95.96%.
- **Thresholds:** none was lowered. The 80% floor and the timing targets in `performance.test.js` and `simultaneous.test.js` are as designed and pass.
- **Not run:** no test was written without being run.
- **No Red seen in Step 15.** The end-to-end test (`guest.e2e.test.js`) passed on its first run, because everything it drives had already been built test-first in Steps 4-13. That is recorded in `memory.md`; the test was not forced to fail.
- **CI:** the scope floor's "run in CI before merge" is met locally by the done-check, as the team's Testing Posture says (a free CI service is decided at the CI stage).

## Earlier tests changed, and why

The plan allowed these changes:

- `test/u1/personal-link.test.js`: the "read-only entry" case now expects the editable S5, because U3 FR4.1 and BR2.1 replace U1's interim read-only page. It checks:
  - the heading;
  - "Changes save as you go. The draw hasn't started yet.";
  - the stored values;
  - the "(optional)" label;
  - the entry form.
- `test/u2/take-part.test.js`: the case for the organizer's old link after switching take-part to No now expects 200 with "This entry was removed." (S7b) instead of 404 (BR3.3).
- `test/u1/not-found.test.js`: not changed. It has no removed-marker case.

No other earlier test broke.

One U3 test was corrected during Step 10. `guest-security.test.js` expected the apostrophe in "We couldn't find that link." to be escaped. That text is template wording, not typed text, so it is not escaped, which is what U1's own not-found test expects.

## Deviations from the plan

None in scope or content. Two details are worth noting, both explained under Key decisions:

- autosave listens on `blur`;
- the dialog's Withdraw button is `type="button"`.

The plan adds no data-model element, and none was added.

## New wording for the owner to see

- "No one has joined yet." / "1 person has joined so far." / "6 people have joined so far." (Q3)
- "This event is full (20 people)."
- "Save changes" (button, shown only with scripts off)
- "Your changes are saved." (after "Save changes" with every field saved)
- "Withdraw from <event name>?" as the title of the no-script confirmation page and the dialog, with "Your entry and answers will be removed."
- "Not saved: This email has already joined."
- "Not saved: The draw has started. Everything is locked."
- "Not saved: <field message>" for a field that fails its rule, for example "Not saved: Enter an email like name@example.com."
- S7b: "This entry was removed." / "You withdrew from this event." / "Go to the event page"

## How to try it by hand

1. Start the app (`npm start`) and create an event with one required question. The event page says "No one has joined yet."
2. Join as a guest. The event page now says "1 person has joined so far." Try joining again with the same email in capitals: you see "This email has already joined." and everything you typed is kept.
3. Open the personal link. Change your name and leave the field: "Saving…" then "Saved ✓" appears under it. Enter a bad email and leave the field: "Not saved: ..." appears and your text stays.
4. Turn scripts off in the browser and reload. The "Save changes" button appears. Change two fields, one of them invalid, and press it. The valid one is saved; the invalid one comes back with its message.
5. Press "Withdraw from event". With scripts on, a dialog opens with Cancel focused, and Escape or Cancel closes it. With scripts off, a confirmation page opens. Withdraw, and the link shows "This entry was removed." Join again: you get a new link.
6. As the organizer, join yourself, then withdraw from your own entry page. Take-part on the organizer page now shows No.
7. Join with 20 people; the event page shows "This event is full (20 people)." and no form.
8. Run the draw. The personal link shows the match, edits are refused, and the event page says joining is closed.
9. Check S3, S5, the withdraw page and S7b in a 320-pixel-wide window with a long name, email and answer. Nothing should scroll sideways (NFR5.1, AC2.1.2: by-hand check).

## Fixes after the code review (iteration 1, READY)

- `src/server.js` `guestRoute`: the cross-site check now runs before the removed-marker answer, so every change under `/p/` meets it first (review Minor 1).
- `src/pages/routes.js` `GET /p/{secret}`: the page's reads run inside one `store.inTransaction`, so a withdrawal or draw committing mid-read cannot mix states (review Minor 2).
- Autosave on `blur` rather than `change` (review Minor 3) is kept as recorded: it matches U2's autosave.
- Full suite after the fixes: 333 tests, all pass.
