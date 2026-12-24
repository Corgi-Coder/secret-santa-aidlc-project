# Reliability Design: U4 Draw rules

Inputs: `construction/u4-draw-rules/nfr-requirements/reliability-requirements.md` (NFR7.1, NFR7.2, NFR8.1, NFR9.1, NFR12.1, NFR12.2, NFR13.1), `functional-design/rules.md` and the store as built (WAL, synchronous FULL).

## Durability and all-or-nothing (NFR7.1, NFR7.2)

- No change to the store: `COMMIT` with synchronous FULL finishes before the 303 is sent, so a finished draw survives a stop.
- `runDraw` writes all matches and calls `event.lock()` inside the one transaction. Any throw rolls everything back. Test: a `computeMatches` stand-in, or a store wrapper, throws after the first insert; then zero match rows and status `open`; a second draw with the real function succeeds.

## Data (NFR8.1)

Match rows keep only two guest ids and a time. U2's delete already clears `match`; no change.

## Input (NFR9.1)

The draw POST reads no field. A test posts `foo=bar&secret=x` and gets the same result as an empty body.

## Code layout and tests (NFR12.1, NFR12.2, NFR13.1)

- New pure module `src/logic/draw-rules.js`: `MIN_PARTICIPANTS = 3`, `TOO_FEW_MESSAGE = 'At least 3 people must join first'`, `drawBarState({ count, drawn })` → `'too-few' | 'ready' | 'locked'`, `readyText(n)`, `missingAnswersText(k)`, `drawConfirmText(n)`. `src/blocks/draw.js` imports the minimum and message from it (replacing U1's interim constants).
- Built test-first; the full suite and 80% coverage gate the merge. No dependency is added.

## Graceful degradation

Without scripts the Start the draw link opens the confirmation page; with scripts it opens the dialog. A lost connection leaves the page unchanged and a retry is safe.
