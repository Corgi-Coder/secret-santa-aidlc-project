<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->

## Red runs (TDD failing output)

Baseline before any change: `node --test "test/**/*.test.js"` → tests 253, pass 253, fail 0.

### Step 3 Red: guests block (`node --test "test/u3/**/*.test.js"`)

```
✖ join with 19 joined adds the 20th; with 20 joined it is refused full and nothing is saved (BR1.3)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
✖ the full check runs after drawn and before the field rules (BR1.3, BR1.4)
  AssertionError [ERR_ASSERTION]: bad fields still answer full
✔ join refuses an email that joined, in another case and with spaces (BR1.2)   (built by U1)
✖ updateField ... (9 tests)  TypeError [Error]: blocks.guests.updateField is not a function
✖ saveEntry ... (2 tests)    TypeError [Error]: blocks.guests.saveEntry is not a function
✔ the U3 helpers start the app and join a guest through the public form
ℹ tests 14
ℹ pass 2
ℹ fail 12
```

Step 4 Green: U3 14/14 pass; Step 5 whole suite 267/267 pass.

### Step 6 Red: pure entry logic (`node --test "test/u3/**/*.test.js"`)

```
SyntaxError: The requested module '../../src/logic/entry.js' does not provide an export named 'joinedCountText'
✖ test\u3\entry-logic.test.js
ℹ tests 15
ℹ pass 14
ℹ fail 1
```

Step 7 Green: U3 22/22 pass; Step 8 refactor (guests block uses validateField and parseFieldName): whole suite 275/275 pass.

### Step 9 Red: request tests (`node --test "test/u3/**/*.test.js"`)

```
✖ event-page: nobody joined / one person / six people / 20 joined (no joined-count line, no full state)
✖ join-rules: 20 joined → full page; organizer-mode join when full
✖ entry-edit: all 7 (no S5, no PATCH /p/{secret}/fields/{field} route → 404 page)
✖ save-changes: all 5 (no POST /p/{secret} route)
✖ withdraw: all 7 (no /p/{secret}/withdraw routes, no S7b)
✖ guest-security: all 6
✖ simultaneous: same-new-email saves, save racing the draw, 20 simultaneous saves
✖ reliability: all 3
✖ performance: field saves + "Save changes"; joins + withdrawals
✔ already passing (built by U1 or by the Step 4 block): closed page, duplicate email kept values,
  join after the draw in both modes, two joins at 19, two joins with the same email, S3/S5 load times
ℹ tests 67
ℹ pass 28
ℹ fail 39
```

Changed earlier tests (`node --test "test/u1/personal-link.test.js" "test/u1/not-found.test.js" "test/u2/take-part.test.js"`):

```
✖ before the draw the personal link shows the editable S5 (BR5.5; U3 FR4.1, BR2.1)
✖ No after joining removes the entry, answers and personal link (AC1.7.2, BR4.1)   (now expects S7b)
ℹ tests 15
ℹ pass 13
ℹ fail 2
```
`test/u1/not-found.test.js` has no removed-marker case, so it is unchanged.

Step 10 Green: U3 67/67 pass (one test fixed on the way: it expected S7a's apostrophe escaped, but that text is template text, as U1's test allows); changed earlier tests 15/15; whole suite 320/320. Step 11 refactor: body reading shared by organizerRoute and guestRoute (handleWithBody); whole suite 320/320.

### Step 12 Red: page script (`node --test "test/u3/**/*.test.js"`)

```
SyntaxError: The requested module '../../public/site.js' does not provide an export named 'startEntry'
✖ test\u3\site-js-entry.test.js
ℹ tests 68
ℹ pass 67
ℹ fail 1
```

Step 13 Green: U3 79/79 pass; Step 14 whole suite 332/332.

### Step 15: end-to-end guest test (`node --test "test/u3/guest.e2e.test.js"`)

No Red was observed: the test passed on its first run (1/1), because every piece it drives was already built test-first in Steps 4-13. Recorded as is, not forced to fail.

### Step 16: full suite with the coverage floor

`node --test --experimental-test-coverage --test-coverage-lines=80 --test-coverage-exclude="test/**" "test/**/*.test.js"` → tests 333, pass 333, fail 0; all files 98.10% lines, 94.65% branches, 98.66% functions; exit code 0.
