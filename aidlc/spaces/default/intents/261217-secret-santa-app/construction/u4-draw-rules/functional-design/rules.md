# Business Rules: U4 Draw rules

Inputs: `inception/requirements-analysis/requirements.md` (FR5.1, FR5.2, FR5.5, FR5.6, NFR1, NFR4, NFR10), `inception/user-stories/stories.md` (US4.1, US4.2, US4.5, U4's share of US4.4), `inception/domain-design/components.md`, `inception/contract-design/contract-summary.md` (C1 `POST /o/{organizerSecret}/draw`, C2 `draw.runDraw`), `inception/refined-mockups/` (mockups.md S2 bar and "Start the draw?" dialog, interaction-spec.md C-07, accessibility-checklist.md A7, A11b), the draw, lock and locked organizer view U1-U3 built, and `functional-design-questions.md` (Q1). Wording comes from the refined mockups; wording marked "(new)" has no mockup source and is listed at the end.

```yaml
rules:
  # Group 1: When the draw may start
  - id: BR1.1
    statement: The draw needs at least 3 people, the organizer included when they joined; with fewer, Start the draw is disabled and the reason is shown in text.
    category: constraint
    applies_to: S2 draw bar, draw.runDraw
    trigger: organizer page shown; draw posted
    logic: IF fewer than 3 Guests exist THEN the bar shows "At least 3 people must join first" with Start the draw disabled, the text tied to the button as its description; a posted draw is refused not-allowed too-few with the same text and nothing is written. OTHERWISE the bar shows "<n> people are in." (n = the count) with Start the draw enabled. The bar's text sits in a polite live region (`role="status"`), as C-07 asks. The refusal message and the bar text are one constant, "At least 3 people must join first", with no full stop, as in the mockup; this replaces U1's interim minimum of 2 and its "At least 2 people must join first." text.
    violation: not-allowed too-few (409); nothing saved
    source: [FR5.1, AC4.1.1, AC4.1.2]

  # Group 2: Confirmation
  - id: BR2.1
    statement: Start the draw asks for confirmation that says afterwards nobody can join, edit, withdraw or redo the draw; Cancel and Escape change nothing and return focus to Start the draw.
    category: policy
    applies_to: S2 "Start the draw?" dialog (C-04)
    trigger: Start the draw pressed (scripts on)
    logic: Open C-04 titled "Start the draw?" with "<n> people will each get someone to buy for. After this, nobody can join, edit or withdraw, the expectations and questions are locked, and the draw can't be redone." and the buttons Cancel and Start the draw. Cancel or Escape closes it, sends nothing and puts focus back on Start the draw. Confirming posts the draw form.
    violation: none (interaction rule)
    source: [FR5.2, AC4.2.1, AC4.2.2, AC4.2.3]
  - id: BR2.2
    statement: When anyone still has an unanswered required question, the confirmation also says how many, and the draw is still allowed.
    category: policy
    applies_to: S2 "Start the draw?" dialog and the no-script confirmation page
    trigger: confirmation shown while k ≥ 1 Guests have at least one required question with no answer or an empty one
    logic: Add the line "1 person hasn't answered every required question. Their giver will see (No answer)." (new) or "<k> people haven't answered every required question. Their givers will see (No answer)." (new). With k = 0 the line is absent. The count k is worked out when the page is built; it is never a list of names. It is advisory only: it can be out of date if a guest answers while the dialog is open, and the draw never depends on it.
    violation: none (warning only)
    source: [FR5.2, Q1]
  - id: BR2.3
    statement: Without scripts, Start the draw opens a confirmation page with the same text; its button posts the draw and a Cancel link returns to the organizer page.
    category: policy
    applies_to: GET /o/{organizerSecret}/draw
    trigger: Start the draw followed as a link (scripts off)
    logic: Show the "Start the draw?" text (BR2.1, BR2.2) as a page with a Start the draw button posting to /o/{organizerSecret}/draw and a Cancel link to /o/{organizerSecret}. IF the event is drawn THEN show the organizer page (locked view) instead. IF fewer than 3 people THEN show the organizer page with the too-few text.
    violation: as BR1.1, BR3.1
    source: [FR5.2]

  # Group 3: Run once and lock
  - id: BR3.1
    statement: The draw runs at most once; a second confirmation, from the same or another device, is refused and changes nothing.
    category: constraint
    applies_to: POST /o/{organizerSecret}/draw, draw.runDraw
    trigger: draw posted
    logic: Inside one transaction that takes the write lock before reading - IF the event is drawn THEN refuse not-allowed already-drawn and show the locked organizer page; ELSE IF fewer than 3 Guests THEN refuse too-few; ELSE compute and write every Match and set status drawn, then redirect to the organizer page. Two posts at once end with one set of Matches.
    violation: not-allowed already-drawn (409)
    source: [FR5.6, AC4.5.1, AC4.4.1]
  - id: BR3.2
    statement: A join at the same moment as the draw either finishes first and is in the draw, or comes after and is refused as closed; nobody is ever joined without a Match.
    category: constraint
    applies_to: draw.runDraw, guests.join
    trigger: a join and a draw at once
    logic: Both run in transactions that take the write lock before reading (as built), so one waits for the other. A join that commits first is counted and matched; a join that starts after sees drawn and is refused with the closed message (built by U1/U3). The same holds for a withdrawal (refused drawn after) and for an organizer-mode join.
    violation: not-allowed drawn for the late join
    source: [FR5.6, NFR10, AC4.5.2]
  - id: BR3.3
    statement: After the draw the organizer page says "The draw has started. Everything is locked." with no button and lists no matches.
    category: policy
    applies_to: S2 after the draw
    trigger: organizer page opened once drawn
    logic: The bar shows the locked text and no Start the draw button (as built by U2); the page holds no recipient name, pairing or Match data anywhere. U4 adds the tests that the page carries no pairing for any number of people.
    violation: none (display rule)
    source: [FR5.5, NFR1, AC4.4.2]

  # Group 4: Draw bar layout
  - id: BR4.1
    statement: The draw bar is fixed to the bottom of the window, except in a window under 480 pixels tall or at 200% zoom, where it sits at the end of the page; it never covers content or the focused item, and it comes last in the tab order.
    category: policy
    applies_to: S2 draw bar (C-07)
    trigger: organizer page shown
    logic: The bar is the last section in the page, so it is reached last by Tab. In windows 480 px tall or more (and below 200% zoom) it is fixed to the bottom and the page has bottom padding at least the bar's height, so nothing is hidden behind it. Under 480 px tall, or at 200% zoom, it is not fixed. Zoom is not detected separately: the mechanism is a `max-height: 479px` media query (CSS pixels), which 200% zoom on a typical laptop window already meets because zooming halves the CSS-pixel height; the by-hand check at 200% zoom confirms it. Below 768 px wide its text sits above a full-width button.
    violation: none (layout rule)
    source: [NFR4, NFR5]
```

## Rules Summary

| Rule | Plain summary |
|------|---------------|
| BR1.1 | At least 3 people; disabled with the reason in text below that |
| BR2.1 | Confirmation with the mockup text; Cancel and Escape change nothing |
| BR2.2 | Confirmation warns how many haven't answered every required question |
| BR2.3 | Without scripts, a confirmation page |
| BR3.1 | The draw runs at most once |
| BR3.2 | A join at the same moment is either in the draw or refused |
| BR3.3 | Locked organizer view, no matches |
| BR4.1 | Draw bar fixed, except on short windows and at 200% zoom |

## New wording (no mockup source)

| Where | Text |
|-------|------|
| Confirmation, one person missing an answer | "1 person hasn't answered every required question. Their giver will see (No answer)." |
| Confirmation, several | "<k> people haven't answered every required question. Their givers will see (No answer)." |
| No-script confirmation page title | "Start the draw?" (the dialog text, shown as a page) |
| Draw bar, ready | "<n> people are in." (from the mockup; with exactly 3 or more, so never singular) |
