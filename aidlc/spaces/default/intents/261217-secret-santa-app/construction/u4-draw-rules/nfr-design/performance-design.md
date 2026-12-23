# Performance Design: U4 Draw rules

Inputs: `construction/u4-draw-rules/nfr-requirements/performance-requirements.md` (NFR6.1, NFR6.2, NFR4.1, NFR5.1), `functional-design/rules.md` (BR1.1, BR2.1, BR4.1), `inception/refined-mockups/interaction-spec.md` (C-07) and the code as built.

## Speed (NFR6.1, NFR6.2)

- `guests.countMissingRequired()` makes one query for all answers (`SELECT guest_id, question_id, text FROM answer`), lists guest ids and questions with the existing calls, and passes them to a pure `countMissingRequiredFrom(guestIds, questions, answers)` in `src/logic/questions.js`, which reuses `unansweredRequiredFrom` per guest. So "missing" means exactly what it means elsewhere (JavaScript `trim()`, as in `unansweredRequiredFrom` and `matchFor`; SQL `TRIM` was rejected because it trims only spaces). At most 20 × 20 answers: trivial.
- The draw itself is U1's `computeMatches` on at most 20 ids plus 20 inserts and one update in one transaction; no change.
- A request-level timing test seeds 20 guests and 20 questions and measures 100 S2 loads, 100 confirmation-page loads (95th percentile under 1 s) and 20 draws on fresh databases (each under 1 s).

## Accessibility (NFR4.1)

- Bar markup (in `renderOrganizer`), last element of `<main>` so it is last in tab order:
  - too-few: `<p id="draw-status" role="status" data-testid="draw-status">At least 3 people must join first</p>` and `<button type="button" disabled aria-describedby="draw-status" data-testid="start-draw-button">Start the draw</button>` (a disabled button inside no form).
  - ready: the same `<p role="status">` with "<n> people are in." and a link `<a class="button-primary" href="/o/:secret/draw" data-testid="start-draw-button">Start the draw</a>`; the script turns the link's click into opening the dialog (as the Delete event link does).
  - locked: the `<p role="status">` with the locked text; no button.
- Dialog: native `<dialog aria-labelledby>` built by the existing `confirmDialog` pattern, with a form posting to `/o/:secret/draw`; `showModal()` keeps focus inside; U2's `wireDialog` returns focus to the Start the draw link on Cancel or Escape.
- No-script confirmation page (`src/pages/draw-confirm.js`, built like U2's `delete-event.js`): rendered through the shared `layout()`, so it has the same skip link and `<main id="main" tabindex="-1">` as every page; its `<h1>` is "Start the draw?", followed by the text, a submit button (form posting to `/o/:secret/draw`) and a Cancel link back to S2. No script is needed on it; nothing is focused automatically (as on the delete confirmation page), and Tab reaches the button then Cancel.
- The missing-answers count k in the dialog is computed when S2 is built. It may be out of date if a guest answers after the page loaded; it is a warning only and the draw does not depend on it (rules.md BR2.2). No refresh is attempted.

## Layout (NFR5.1)

`layout()` in `src/pages/render.js` gains an optional `mainClass` added to `<main class="page-main …">`; `renderOrganizer` passes `page-main--draw-bar`. In `public/site.css`:

```css
.draw-bar { position: static; margin-top: 1.5rem; }   /* default and short windows */
@media (min-height: 480px) {
  .draw-bar { position: fixed; left: 0; right: 0; bottom: 0; z-index: 10; border-radius: 0; }
  .page-main--draw-bar { padding-bottom: 8rem; }      /* above the bar's height, even stacked */
  html:has(.page-main--draw-bar) { scroll-padding-bottom: 8rem; } /* focused items scroll clear of the bar */
}
@media (max-width: 767px) {
  .draw-bar { flex-direction: column; align-items: stretch; }
  .draw-bar .button-primary { width: 100%; text-align: center; }
}
```

The `z-index` keeps the bar above page content; the padding keeps the last content above it, and `scroll-padding-bottom` makes the browser scroll a newly focused item clear of the bar (WCAG 2.4.11). Where `:has` is unsupported, only the scroll padding is lost; the padding still holds. Zoom is handled by the `min-height` query in CSS pixels (200% zoom halves the CSS height of a laptop window to under 480). Stacked under 768 px wide, the bar is one text line plus a full-width button with 1rem padding (about 6rem), under the 8rem of padding. The by-hand check at 320 px wide, a 400 px tall window and 200% zoom, including tabbing through S2 with the bar fixed, is recorded in the U4 code summary.
