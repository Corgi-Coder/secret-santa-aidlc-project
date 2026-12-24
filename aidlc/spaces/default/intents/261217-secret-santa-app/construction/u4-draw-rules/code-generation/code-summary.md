# Code Summary: U4 Draw rules

Built test-first from `code-generation-plan.md` (all 17 steps ticked). No package, library or tool was added; only `node:` modules (NFR13.1).

## What changed, by file

### New

| File | What it does |
|------|--------------|
| `src/logic/draw-rules.js` | Pure rules (NFR12.2): `MIN_PARTICIPANTS = 3`, `TOO_FEW_MESSAGE`, `drawBarState({ count, drawn })` → `too-few` / `ready` / `locked`, `readyText(n)`, `drawConfirmText(n)`, `missingAnswersText(k)` (BR1.1, BR2.1, BR2.2, C-07) |
| `src/pages/draw-confirm.js` | The no-script "Start the draw?" page (BR2.3), built like `delete-event.js`. It gets only the event name, n, k and the organizer path |
| `test/u4/` (14 files) | `helpers.js` (re-exports U3's helpers, adds `drawUrl`, `postDraw`, `matchCount`, `assertNoPairings`) and 13 test files, 71 tests |

### Changed

| File | Change |
|------|--------|
| `src/blocks/draw.js` | Takes the minimum and the message from `draw-rules.js`. This replaces U1's interim `MIN_PARTICIPANTS = 2` and its text (BR1.1) |
| `src/blocks/guests.js` | New `countMissingRequired()`: one query for every answer, the guest ids, the questions, then the pure count. It returns one integer (BR2.2, NFR1.2, NFR6.2) |
| `src/logic/questions.js` | New pure `countMissingRequiredFrom(guestIds, questions, answers)`, which reuses `unansweredRequiredFrom` for each guest |
| `src/pages/organizer.js` | The draw bar's three states: a `role="status"` paragraph `#draw-status`; too few gives a disabled `<button>` with `aria-describedby="draw-status"` and no form; ready gives a link to `/o/{secret}/draw` and the "Start the draw?" dialog with the warning line; locked gives the text only. The bar is the last element of `<main>` and carries `data-testid="draw-bar"`. The page passes `mainClass: 'page-main--draw-bar'`. The unused `drawAction` parameter was removed |
| `src/pages/render.js` | `layout()` takes an optional `mainClass` |
| `src/pages/routes.js` | New `GET /o/:secret/draw` (`organizer: true, body: 'none'`). Inside one transaction it picks the confirmation page, the too-few S2 or the locked S2, and it never draws. `POST /o/:secret/draw` gains `organizer: true, body: 'form'` (see the U1 fix below). S2 now gets k (`missingCount`) |
| `public/site.js` | `wireDraw`, built on `wireDialog` and hooked in `startOrganizer`. A click on the link is prevented and opens the dialog with Cancel focused. Cancel or Escape sends nothing and puts focus back on the link. The dialog's Start the draw submits its form. With the too-few or locked bar nothing is wired |
| `public/site.css` | The bar is static by default (text left, button right, `margin-top`). Inside `@media (min-height: 480px)` it is fixed to the bottom with `z-index: 10`, `.page-main--draw-bar` gets `padding-bottom: 8rem` and the page gets `scroll-padding-bottom: 8rem`. Under 768 px wide it stacks the text above a full-width button. New `.draw-missing-answers` (bold) |
| `package.json` | New `test:u4` script. Still no dependency |

## The U1 cross-site fix

`POST /o/{organizerSecret}/draw` was built by U1 without `organizer: true`. It checked the secret itself and never checked `Sec-Fetch-Site`, so another site could make the organizer's browser start the draw. It now goes through `organizerRoute` like every other organizer change. The steps run in this order: the secret first (anything else gets the same S7a), then `isCrossSiteFetch` (Sec-Fetch-Site present and not `same-origin`/`none` gets 404 and no match; Origin is never read), then the 64 KB body limit, then the handler. The handler checks the secret once more inside the draw transaction, as the organizer-mode join does, because the body is read after the guard. `test/u4/draw-security.test.js` covers this: a cross-site post gets 404 and no match, and `same-origin` plus `Origin: null` draws. In the Red run (Step 9) the cross-site post did draw.

## Earlier tests changed, and why

The planned change is in `test/u1/draw.test.js`. The too-few case now uses 2 guests and expects "At least 3 people must join first" with no full stop (BR1.1 replaces U1's interim minimum of 2).

When the minimum went from 2 to 3 (Step 4), 23 earlier tests in 17 files failed. Every one of them failed for the same reason: its set-up started the draw with only 2 people, which BR1.1 now refuses. These tests changed only as far as the new requirement needs. Each draw got a third person, and the counts that follow from that went from 2 to 3. Where a test expected the one recipient that 2 people allow, it now accepts either of the other people, because 3 people can be matched more than one way. Each change has a `U4 BR1.1` comment.

| File | Change |
|------|--------|
| `test/u1/draw-block.test.js` | Third guest in the already-drawn, fault and matchFor tests; the too-few case uses 2 guests; matchFor checks the 3-way rotation |
| `test/u1/draw.test.js` | Third guest in the two draw tests (3 matches); the too-few case as planned |
| `test/u1/join.test.js` | Third guest before the draw; guest count 3 |
| `test/u1/security.test.js` | Third guest before the `/o/` draw post in the cross-site test |
| `test/u1/skeleton.e2e.test.js` | The walking skeleton now has three guests join. Each sees someone else as their recipient, and everyone is someone's recipient |
| `test/u2/delete-event.test.js` | `seededEvent` adds a third guest, so its draw happens; the texts and counts become 3 guests |
| `test/u2/draw-access-clear.test.js` | A fourth guest joins (one withdraws), so 3 are drawn |
| `test/u2/expectations.test.js`, `questions-api.test.js`, `take-part.test.js` (2 tests) | Third guest before the draw; take-part's guest count 3 |
| `test/u2/organizer.e2e.test.js` | Ben joins before the draw; the delete text says 3 guests |
| `test/u3/entry-edit.test.js` (2 tests) | Cy joins before the draw. The test finds Ana's giver among Ben and Cy, and Ana's own recipient is Ben or Cy |
| `test/u3/event-page.test.js`, `join-rules.test.js` | Third guest before the draw; join-rules' count 3 |
| `test/u3/save-changes.test.js`, `withdraw.test.js` | Cy joins before the draw; the recipient is Ben or Cy; withdraw's count 3 |
| `test/u3/simultaneous.test.js` | Cy joins. Amy's giver (Bob or Cy) shows the stored name |

No earlier test was changed for any other reason.

## New wording

These have no mockup source. They follow functional design rules.md, and the owner chose a warning in Q1:

- "1 person hasn't answered every required question. Their giver will see (No answer)."
- "<k> people haven't answered every required question. Their givers will see (No answer)."
- "Start the draw?" as the title and `<h1>` of the no-script confirmation page, followed by the dialog's text

From the mockup (C-07, S2):

- Too few: "At least 3 people must join first", with no full stop. This replaces U1's "At least 2 people must join first.", and it now shows in the bar whenever fewer than 3 have joined, not only after a refused draw.
- Ready: "<n> people are in."
- Dialog: "<n> people will each get someone to buy for. After this, nobody can join, edit or withdraw, the expectations and questions are locked, and the draw can't be redone." with Cancel and Start the draw.

## Red failing-output summaries (unit-scoped command `node --test "test/u4/**/*.test.js"`)

| Step | Result | Why it failed |
|------|--------|---------------|
| 3 (draw and guests blocks) | 13 tests, 7 fail, 6 pass | `runDraw` with 2 guests returned `{ kind: 'ok' }` (deepEqual failed). Six times: `TypeError: blocks.guests.countMissingRequired is not a function`. The 5 new tests that passed cover behaviour U1 already had (0/1 too-few, 3 guests, already-drawn, fault rollback, durability), plus the runner smoke test |
| 6 (pure rules) | 14 tests, 1 file fails | `SyntaxError: The requested module '../../src/logic/draw-rules.js' does not provide an export named 'drawBarState'`, so none of draw-rules.test.js's 6 tests ran |
| 9 (pages over HTTP) | 56 tests, 18 fail, 38 pass | The draw bar had no status paragraph, no ready text, no link and no `page-main--draw-bar` (5). The dialog and `GET /o/{secret}/draw` did not exist; GET answered 404 (6). The locked status had no `role="status"` and the too-few text was U1's (2). The cross-site draw post drew, which is the U1 gap; GET draw had no page headers; the markup test got 404 on the confirmation page; the refused-draws log test drew on the cross-site post (4). Performance: the confirmation page answered 404 (1) |
| 12 (page script and CSS) | 68 tests, 10 fail, 58 pass | No `wireDraw`: the click was not prevented and the dialog did not open (6). No min-height block, z-index, padding, scroll padding, stacking or space-between (4). The 2 that passed assert that nothing is wired (too few or locked, and no `showModal`) |
| 15 (end to end) | Passed at its first run | The code it exercises was built in Steps 10-13, so this test had no failing phase |

## Final result

- Whole suite: **404 tests, 404 pass** (333 before U4; 71 are U4's).
- `node --test --experimental-test-coverage --test-coverage-lines=80 --test-coverage-exclude="test/**" "test/**/*.test.js"` exits 0. **98.19% line coverage** (94.78% branches, 98.73% functions). `draw-rules.js`, `draw-confirm.js`, `organizer.js` and `questions.js` are at 100% of lines.
- `node --test "test/u1/draw.test.js"` on its own: 4 pass.
- `traceability.json` validates with no gaps (38 ids, all U4's own).

## Not built (outside the approved plan)

- C-07's "After the draw, focus moves to the bar's locked message": the draw post ends in a full-page redirect, and the plan has no step for moving focus there.
- The dialog's Start the draw submits its form straight away, as U3's Withdraw dialog does, so it shows no "Starting…" label. The no-script page's button does show "Starting…".

## By-hand checks

| # | Check | Date | Device(s) | Result |
|---|-------|------|-----------|--------|
| 1-2 | Two people joined: "At least 3 people must join first", Start the draw greyed out | 2026-12-23 | Computer browser, incognito window, iPhone (Funnel) | Pass |
| 3 | A third person joined: "3 people are in." | 2026-12-23 | Computer browser, incognito window, iPhone (Funnel) | Pass |
| 4 | Start the draw opens the warning dialog; Escape returns focus to Start the draw | 2026-12-23 | Computer browser | Pass |
| 5 | After the draw: "Everything is locked.", no matches on the organizer page, each guest's link shows only their own match | 2026-12-23 | Computer browser, incognito window, iPhone (Funnel) | Pass |
| 6 | Short window and 200% zoom: the draw bar covers nothing; keyboard pass with the bar | 2026-12-23 | iPhone; computer browser at 200% zoom | Pass: phone width, 200% zoom and keyboard-only passed; a window under 480 px tall was not checked separately |

Recorded from the owner's answers in chat (messages e88a5e33 and 56e5cf0e); the owner reviewed in Claude Desktop, where this file is read-only.

## How to try it by hand

1. Start the app with `SANTA_DB_PATH=data/check.db` as for the skeleton check, and create an event with one required question.
2. Have two people join (your phone and an incognito window). The bar says "At least 3 people must join first" and Start the draw is greyed out.
3. A third person joins. The bar says "3 people are in." Then add a second required question, which the three who joined have not answered.
4. Press Start the draw. The dialog says nobody can join, edit or withdraw afterwards, and that 3 people haven't answered every required question. Press Escape: focus goes back to Start the draw. Press it again and confirm.
5. The bar says "The draw has started. Everything is locked." and no matches are shown. Each guest's link shows their match.
6. With a fresh event, before the draw: shrink the window to under 480 px tall, then zoom to 200%. The draw bar should sit at the end of the page and cover nothing. Then tab through the page with the bar fixed: no focused item should hide behind it. At 320 px wide the text should sit above a full-width button.
7. Without scripts (turn JavaScript off), Start the draw opens the "Start the draw?" page. Its Cancel goes back to the organizer page.
8. Write the date, devices and results under "By-hand checks", then stop the app and delete `data/check.db*`.

## Notes after the code review

- `test/u1/draw.test.js` lines 29-31 ("no pairings on S2" in place of "no names on S2") were changed by U2, not U4: U2's FR2.3/BR3.1 show joined names on S2. U4 changed only the too-few case in that file.
- The too-few text showing twice after a refused draw (top alert and bar) was raised with the owner before the unit checkpoint.

- **Owner's decision on the repeated text (2026-12-23):** show "At least 3 people must join first" in the draw bar only. `src/pages/routes.js` no longer passes the too-few text as the top message on the refused draw (409). The already-drawn refusal keeps its top message. `test/u4/draw-run.test.js` now checks that there is no top copy. Full suite: 404 tests, all pass, 98.19% line coverage.
