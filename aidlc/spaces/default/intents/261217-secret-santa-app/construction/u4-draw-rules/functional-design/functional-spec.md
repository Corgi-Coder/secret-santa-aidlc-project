# Functional Specification: U4 Draw rules

Inputs: `entities.md`, `rules.md` and `functional-design-questions.md` (Q1) in this folder; `inception/units-generation/unit-of-work.md` (U4) and `unit-of-work-story-map.md`; `inception/user-stories/stories.md`; `inception/requirements-analysis/requirements.md`; `inception/domain-design/components.md`; `inception/contract-design/contract-summary.md`; `inception/refined-mockups/` (mockups.md, interaction-spec.md C-07, accessibility-checklist.md); and the code U1-U3 built, which U4 extends.

## Scope

U4 builds the rules around starting the draw: the minimum of 3 people, the draw bar's states and layout, the "Start the draw?" confirmation (with a warning about missing required answers and a no-script confirmation page), running once under simultaneous presses and joins, and the tests for the locked organizer view.

Not in U4: the matching itself and its fairness (U1 built `computeMatches` and its tests, US4.3), the lock on joining, editing, withdrawing, expectations, questions and take-part (U1-U3), S6 My match (U1), links and recovery (U5).

## Workflows

### W1 Organizer page draw bar (US4.1; BR1.1, BR3.3, BR4.1)

1. The organizer opens S2. The bar is the last section.
2. Fewer than 3 joined: "At least 3 people must join first" and a disabled Start the draw. 3 or more: "<n> people are in." and an enabled Start the draw. Drawn: "The draw has started. Everything is locked." and no button.

### W2 Start the draw with scripts on (US4.2; BR2.1, BR2.2, BR3.1)

1. Start the draw opens the "Start the draw?" dialog, with the missing-answers line when k ≥ 1.
2. Cancel or Escape: closed, nothing sent, focus on Start the draw.
3. Start the draw in the dialog posts `POST /o/{organizerSecret}/draw` (cross-site and secret checks as built). Success: 303 to S2 in the locked view. Refused already-drawn or too-few: 409 with S2 in its current state and the message.

### W3 Start the draw with scripts off (US4.2; BR2.3)

1. Start the draw is a link to `GET /o/{organizerSecret}/draw`: a page with the dialog's text, a Start the draw button and a Cancel link.
2. The button posts as in W2 step 3.

### W4 Simultaneous actions (US4.5; BR3.1, BR3.2)

1. Two confirmations at once: one draws; the other is refused already-drawn and sees the locked view. One set of Matches exists.
2. A join and a draw at once: the join is either matched or refused as closed.

## State Transitions

```mermaid
stateDiagram-v2
    [*] --> TooFew: fewer than 3 joined
    TooFew --> Ready: third person joins
    Ready --> TooFew: someone withdraws to 2
    Ready --> Drawn: draw confirmed (once)
    Drawn --> [*]: event deleted
```

Text fallback: the bar is TooFew with fewer than 3 people and Ready with 3 or more; joins and withdrawals move it between them. Confirming the draw in Ready moves it to Drawn once, and only deleting the event ends that.

## Entity-Relationship View (derived from entities.md)

```mermaid
erDiagram
    EVENT ||--o{ GUEST : has
    GUEST ||--o| MATCH : "gives (after the draw)"
```

Text fallback: the Event has Guests; after the draw each Guest gives through exactly one Match.

## Rules Summary (derived from rules.md)

| Rule | Workflow |
|------|----------|
| BR1.1 At least 3 | W1, W2 |
| BR2.1 Confirmation | W2 |
| BR2.2 Missing-answers warning | W2, W3 |
| BR2.3 No-script confirmation page | W3 |
| BR3.1 Runs once | W2, W4 |
| BR3.2 Join at the same moment | W4 |
| BR3.3 Locked view, no matches | W1 |
| BR4.1 Bar layout | W1 |

## Edge Cases

| Case | Behaviour |
|------|-----------|
| Someone withdraws while the dialog is open, leaving 2 | The post is refused too-few; S2 shows 2 people and the disabled button (BR1.1) |
| The organizer confirms twice quickly, or from phone and computer | One draw; the second sees the locked view (BR3.1) |
| A guest joins at the moment of the draw | Either matched or refused as closed (BR3.2) |
| A required question was added after some joined | The confirmation counts them; the draw still runs and their givers see "(No answer)" (BR2.2) |
| Exactly 3 people, all must have someone | As built by U1's matching (US4.3) |
| A window 400 px tall, or 200% zoom | The bar is not fixed and sits at the end of the page (BR4.1) |
| The no-script confirmation page opened after the draw | Shows the locked organizer page (BR2.3) |

## Additions to C1 (web addresses)

| Method and path | Purpose | Responses |
|-----------------|---------|-----------|
| `GET /o/{organizerSecret}/draw` | No-script confirmation page (BR2.3) - added by U4 | 200 page; 200 S2 when drawn or too few; 404 S7a for a wrong secret |
| `POST /o/{organizerSecret}/draw` | Already in C1; U4 adds the too-few minimum of 3 | 303 to S2; 409 S2 for already-drawn or too-few; 404 S7a |

## Stories

| Story | Acceptance criteria | Rules |
|-------|---------------------|-------|
| US4.1 | AC4.1.1, AC4.1.2 | BR1.1 |
| US4.2 | AC4.2.1, AC4.2.2, AC4.2.3 | BR2.1-BR2.3 |
| US4.4 (U4's share) | AC4.4.1 for starting the draw again; AC4.4.2 | BR3.1, BR3.3 |
| US4.5 | AC4.5.1, AC4.5.2 | BR3.1, BR3.2 |

U1's `test/u1/draw.test.js` too-few case (fewer than 2) changes with BR1.1's minimum of 3.
