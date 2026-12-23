# Functional Specification: U2 Event setup

Inputs: `inception/units-generation/unit-of-work.md` (U2), `unit-of-work-story-map.md`, `inception/user-stories/stories.md` (US1.3, US1.4, US1.5, US1.6, US1.7, US6.3 and U2's share of US4.4), `inception/requirements-analysis/requirements.md`, `inception/domain-design/components.md` and `decisions.md` (ADR-005, ADR-006), `inception/contract-design/contract-summary.md` (C1, C2), `inception/refined-mockups/mockups.md` (S2, S8, C-01, C-03, C-04, C-08), U1's functional design and `functional-design-questions.md` (Q1-Q4).

This file is the source of truth for U2's workflows and state transitions. `entities.md` holds the data shape and `rules.md` the decision logic; the diagram and rules summary below are derived from them.

## Scope

U2 builds everything the organizer sets up on the organizer page (S2) and the start page's one-event rule (S8). It builds on U1's blocks and pages and adds no record kinds. Every request that changes data runs in one transaction opened by Pages (ADR-005) and starts by checking that the event is still open (BR6.1), so a change racing the draw either finishes before the lock or is refused.

Not in U2: the S3 joined count and full-event message, editing or withdrawing an entry (U3); the at-least-3 rule and draw confirmation (U4); Lost a link? and the host-only page (U5).

## Workflows

### W1 Start page (US1.3, BR1.1)

1. A browser opens `/`.
2. IF an event exists THEN show S8; OTHERWISE show S1.
3. A post to create an event while one exists is refused `not-allowed` `event-exists` and shows S8; nothing is stored.

### W2 Organizer page (US1.6, US1.7, US1.4, US1.5, BR3.1, BR4.3, BR6.1, BR6.2)

1. The organizer link opens S2 (U1 resolves the secret).
2. Who has joined: read only names, the organizer flag and join times (never answers, emails or matches). Sort names alphabetically ignoring case, then by join time. Show "Who has joined: N people" ("1 person") or the empty state.
3. Take-part block: the radio buttons with the status line from BR4.3.
4. Gift expectations, then Questions for guests in position order, numbered 1..n, with "k of 20" or the limit line.
5. IF drawn THEN steps 3-4 render as plain text with no controls, and the bar reads "The draw has started. Everything is locked."
6. A `<noscript>` notice shows when scripts are off (BR6.2, Q4).

### W3 Gift expectations autosave (US1.4, BR1.2, BR6.3)

1. The organizer leaves the expectations field; the page shows "Saving…" and sends the value.
2. In one transaction: IF drawn THEN refuse `not-allowed` `drawn`. Trim it; IF over 2,000 THEN refuse `invalid`. OTHERWISE store it.
3. The page shows "Saved ✓", or the message, or reloads into the locked view on `drawn`. The event page reads the stored text on its next load.

### W4 Questions (US1.5, BR2.1-BR2.4)

- **Add.** "+ Add a question" adds an empty row and moves focus to it. Leaving it empty removes the row with no request. Leaving it with wording sends an add with the row's Required/Optional choice (default Required). In one transaction: drawn check, 20-question check, length check, then store it at the end. The row then holds the new questionId; later edits are W4 Edit. Each row has at most one save in flight: changes made while the add is pending (another blur, a Required/Optional change) are queued and sent as one edit once the questionId arrives, so an add is never sent twice for one row. If the add is refused, the row keeps the typed text and the next blur tries the add again.
- **Edit.** Leaving a stored question's wording field, or changing its Required/Optional choice, sends a change. In one transaction: drawn check, the question exists, the length check; store it. Answers are not touched (AC1.5.2).
- **Delete.** Delete opens C-04 with the wording and, when anyone answered it, the note that answers go too. Cancel changes nothing. Confirm sends the delete; in one transaction: drawn check, then remove its answers (`guests.removeAnswersFor`) and the question. The row disappears and the count drops.
- **Earlier guests.** A required question added later, or switched to Required (Q2), is unanswered for guests who did not answer it. U2 builds `guests.unansweredRequired` and adds "Needs an answer" beside each such question on U1's read-only entry page (BR2.4). U3 reuses the function in the editable entry (S5) and refuses a save until they are answered. C2's note for this function moves from U3 to U2.

### W5 Take part and the organizer's entry (US1.7, ADR-006, BR4.1-BR4.3)

1. Choosing Yes stores Yes. The status line shows "You haven't joined yet." with "Join from the event page" (the organizer-mode join), unless they have joined.
2. The organizer-mode join (`/o/{secret}/join`) shows the S3 join form with the note "Join here so your organizer page knows it's you." A valid post runs every rule of an ordinary join (U1's, and U3's guest limit once built, which the organizer counts toward) and, in the same transaction, marks the new Guest as the organizer and stores Yes, even if the choice was No; the browser goes to S4 with the organizer's own personal link. If an organizer Guest already exists, the address sends the browser back to S2. After the draw, it is refused as `drawn` and the browser goes back to S2's locked view. Joining through the public event link makes an ordinary guest, never the organizer (ADR-006); the organizer page then still says "You haven't joined yet".
3. Choosing No with no organizer Guest stores No.
4. Choosing No with an organizer Guest opens C-04 "Stop taking part? Your entry and answers will be removed, as if you withdrew." Cancel puts the radio back to Yes and sends nothing. Confirm sends No; in one transaction: drawn check, remove the organizer's Guest (answers deleted, personal secret revoked to a removed marker) and store No.
5. Every save answers `{ takingPart, joined }`; the status line updates from it.

### W6 Delete the event (US6.3, BR5.1)

1. "Delete event" opens C-04 naming the number of guests. Cancel changes nothing (AC6.3.2). Without scripts, the button is a link to `GET /o/{secret}/delete`, a plain confirmation page with the same text, a Cancel link back to S2 and the Delete event form.
2. Confirm posts to `/o/{secret}/delete`. In one transaction, in this order: matches, answers, guests, link secrets and removed markers, questions, the event (BR5.1). A store fault rolls everything back and shows the fault page.
3. After it commits, remove the backup copies: files in `SANTA_BACKUP_DIR` (U1's setting) whose names match the backup command's `santa-YYYYMMDD-HHMMSS` pattern. Nothing else in the folder is touched; a missing folder means nothing to remove.
4. IF all are gone THEN redirect to `/`, which shows S1 (AC6.3.1). IF any remain THEN log their names and redirect to `/deleted/{token}` (a one-time random token made by the delete), which lists them to delete by hand (Q3); reloading it shows them again until the app restarts or a new event is created. The start page offers S1 either way.
5. Every old link now resolves to nothing and shows S7a (AC6.3.3).

Deleting is allowed before and after the draw. The leftover-file page shows names only, never data.

### W7 Locked view (U2's share of US4.4, BR6.1)

Every U2 change (expectations, add, edit or delete a question, take part, organizer join) checks the drawn status inside its transaction and is refused `not-allowed` `drawn` with nothing saved. The organizer page shows those sections as plain text. Delete event stays available.

## State Transitions

U2 adds no status values. It uses U1's Event lifecycle and adds the deleted end state:

```mermaid
stateDiagram-v2
  [*] --> open: create event (U1)
  open --> open: change expectations, questions or take-part (U2)
  open --> drawn: start the draw (U1, U4)
  open --> [*]: delete event (U2)
  drawn --> [*]: delete event (U2)
```

Text fallback: none → open (create) → drawn (draw); deleting from open or drawn removes the event. Changes are allowed only while open.

The organizer's take-part status (derived, not stored as one field):

| From | Action | To |
|------|--------|----|
| No | choose Yes | Yes, not joined |
| Yes, not joined | join from the organizer page | Yes, joined |
| Yes, not joined | choose No | No |
| Yes, joined | choose No and confirm | No (entry removed) |
| Yes, joined | choose No and cancel | Yes, joined |
| Yes, joined | the draw starts | read-only: "You joined and are in the draw." |
| No, or Yes not joined | the draw starts | read-only: "You're not in the draw." |

## Entity-Relationship View (derived from entities.md)

```mermaid
erDiagram
  EVENT ||--o{ QUESTION : has
  EVENT ||--o{ GUEST : has
  GUEST ||--o{ ANSWER : gives
  QUESTION ||--o{ ANSWER : "answered by"
```

Text fallback: Event has 0-20 Questions and any number of Guests; each Answer belongs to one Guest and one Question; deleting a Question removes its Answers; deleting the Event removes everything.

## Rules Summary (derived from rules.md)

| ID | Rule |
|----|------|
| BR1.1 | One event: S8 instead of the create form |
| BR1.2 | Expectations autosave, up to 2,000 |
| BR2.1 | Add a question, 1-200, up to 20 |
| BR2.2 | Edit wording or Required; answers kept |
| BR2.3 | Delete a question and its answers together |
| BR2.4 | Unanswered required questions per guest |
| BR3.1 | Joined names A-Z, total, empty state; names only |
| BR4.1 | Take part; No after joining removes the entry |
| BR4.2 | Organizer-mode join marks the organizer |
| BR4.3 | "You have joined" status |
| BR5.1 | Delete everything, then backups; name leftovers |
| BR6.1 | Locked after the draw |
| BR6.2 | Scripts-off notice |
| BR6.3 | Save feedback and error shapes |

## Edge Cases

- **Two tabs editing one question**: the last save wins; each save is whole, and saving the same value again is harmless (NFR10).
- **A question deleted in one tab, edited in another**: the edit is refused `not-found`; the page reloads.
- **Adding the 21st question from two tabs at once**: the transactions run one after another, so one gets the limit message.
- **The draw starts while a field is being edited**: the save is refused `drawn` and the page reloads into the locked view.
- **The organizer joins from two tabs at once**: the second join sees an organizer Guest and goes back to S2; U1's email check refuses a duplicate too.
- **Delete pressed twice**: the second post finds no event, so its organizer link is not-found and it shows S7a; nothing else happens.
- **Names that differ only by case or accents** ("ana", "Ana", "Ána"): all are shown; they sort together and order follows join time.
- **A new question row saved twice quickly**: one add, then one queued edit; never two questions.
- **The organizer chose Yes but never joined, then the draw starts**: the locked view says "You're not in the draw."

## Additions to C1 (web addresses)

U2 adds these responses beyond those C1 already lists; they follow C1's error kinds and secret rules:

| Address | Response |
|---------|----------|
| `GET /o/{secret}/delete` | 200 plain delete confirmation page (no-script path); 404 S7a for a wrong secret |
| `POST /o/{secret}/delete` | 303 to `/` when every backup copy was removed, or 303 to `/deleted/{token}` when some were not |
| `GET /deleted/{token}` | 200 "The event was deleted." page listing leftover backup file names; 404 S7a for any other token |
| `GET /o/{secret}/join` | 303 to S2 when the organizer already joined or the event is drawn |
| `POST /o/{secret}/join` | 409 re-shows S2's locked view when drawn |
- **Typed text with markup** in expectations, questions or names is shown as plain text (NFR3, U1 BR5.1).

## Stories

From `inception/user-stories/stories.md`, U2 implements: US1.3, US1.4, US1.5, US1.6, US1.7, US6.3 and the expectations, questions and take-part part of US4.4 (AC4.4.1). AC4.4.2 belongs to U4.
