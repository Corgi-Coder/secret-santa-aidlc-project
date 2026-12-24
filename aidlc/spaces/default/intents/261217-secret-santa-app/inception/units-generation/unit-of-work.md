# Units of Work: Secret Santa Web App

Inputs: `inception/domain-design/components.md` (Event, Guests, Draw, Access, Pages) and `decisions.md` (ADR-001 to ADR-006), `inception/requirements-analysis/requirements.md`, `inception/user-stories/stories.md`, `inception/refined-mockups/mockups.md` and `interaction-spec.md`, team practices, and the answers in `units-generation-questions.md` (Q1-Q5, plan approved).

**Deployment model (Q3).** One app: a single program started on the owner's computer, with one data store. Every Unit adds code to that program; no Unit is deployed on its own. All five Units are kind `service`.

**Cut (Q1, Q2).** By feature slice. U1 is the walking skeleton through all five building blocks (team practice: always). Each later Unit completes one area of the app through every block it touches.

**Lock after the draw (Q5).** Each Unit makes the actions it builds refuse changes once the draw has started, and tests that refusal itself. US4.4 is therefore shared by U2, U3 and U4.

**Text and accessibility, every Unit.** Typed text is shown as plain text (NFR3); screens meet the refined mockups and `accessibility-checklist.md` (NFR4, NFR5); errors are logged without personal data or secrets (NFR11); pure logic stays apart from page code with randomness passed in (NFR12, team practice); requirement IDs go in comments next to the code (team practice).

## Unit Index

| Unit ID | Directory | Name | Kind | Complexity | Depends on |
|---------|-----------|------|------|------------|------------|
| U1 | u1-walking-skeleton | Walking skeleton | service | L | — |
| U2 | u2-event-setup | Event setup | service | M | U1 |
| U3 | u3-joining-and-entries | Joining and entries | service | M | U1 |
| U4 | u4-draw-rules | Draw rules | service | S | U1 |
| U5 | u5-links-and-recovery | Links and recovery | service | S | U1 |

## U1 Walking skeleton (`u1-walking-skeleton`)

**Description.** The thinnest version of the whole app that works end to end: the organizer creates the event, a guest on their own device joins, the draw runs and the guest sees their match.

**Boundaries.** Touches all five blocks with their core paths only. Sets up the program, the data store with its all-or-nothing transactions (ADR-005), the secure random source, the error log, the page frame and the route by which guests reach the owner's computer.

**Responsibilities (what it builds).**
- Program start-up, the data store and transactions, the error log, the shared page frame (header, skip link, main column) and the design tokens from `design-system-mapping.md`.
- Event: create the event with name, expectations and take-part choice and their limits (FR1.1, NFR9); the open/drawn status and the one-way lock (FR5.5, FR5.6 core).
- Access: create the organizer secret and personal secrets (FR1.2, NFR2); resolve every link; the not-found page for unknown links (FR8.1).
- Guests: join with name, email and answers to any questions, with field validation (FR3.2, NFR9); issue the personal link (FR3.4).
- Draw: the pure derangement with injected randomness (FR5.3, FR5.4); store the matches and lock in one step (ADR-003); a plain Start the draw button.
- Pages: S1 Create event, S2 organizer page with Your links (C-02), S3 Event page with the join form, S4 You're in, S6 My match, S7a Not found.
- Guest route: a guest's own device can reach the app (team practice; the route is chosen in Infrastructure Design).
- After the draw, joining and drawing again are refused (its share of FR5.5).

**Not in U1.** Question editing, editing or withdrawing an entry, the at-least-3 rule, the draw confirmation, re-sharing and the hosting-computer page; these are U2-U5.

**Implementation notes.** Questions and answers are seeded in tests so the join form and match page can be tested before U2 builds the editor. The skeleton is approved after it passes the project's verification command with a guest on another device (team practice).

## U2 Event setup (`u2-event-setup`)

**Description.** Everything the organizer sets up and manages on the organizer page.

**Boundaries.** Mostly Event, with Guests for counts, answers removed with a deleted question, and the organizer's own entry; Access and Draw for deleting the event.

**Responsibilities (what it builds).**
- S8 Event already set up and the one-event rule (FR1.3).
- Gift expectations with autosave (C-01) (FR2.1).
- C-03 Question editor: add, edit, mark required or optional, delete with confirmation, the 20-question limit; deleting removes its answers; a new required question shows as unanswered for guests who joined earlier (FR2.2).
- Who has joined: names, total and empty state, never answers or matches (FR2.3, NFR1).
- C-08 Take-part choice, the organizer-mode join route and the "You have joined" status; stopping after joining removes the organizer's entry (FR2.4, ADR-006).
- Delete event with C-04 confirmation, removing everything in one transaction (FR2.6, NFR8).
- After the draw: expectations, questions and the take-part choice become read-only and refuse changes (its share of FR5.5).

## U3 Joining and entries (`u3-joining-and-entries`)

**Description.** Everything a guest does before the draw beyond the basic join.

**Boundaries.** Guests, with Event for the draw status and question rules and Access for revoking personal links.

**Responsibilities (what it builds).**
- S3 additions: the joined count with no names (FR3.1), the full-event message (FR3.5), joining closed after the draw (FR3.6), limit hints and exact messages.
- Duplicate email refused, comparing without case or surrounding spaces (FR3.3).
- S5 My entry: autosave per field with its validation and "Needs an answer" (FR4.1).
- Withdraw with confirmation; S7b This entry was removed; a new link on joining again (FR4.2).
- Simultaneous joins and double submits act as one after another (NFR10, its share).
- After the draw: editing and withdrawing refuse changes, and the entry link shows the match (its share of FR5.5).

## U4 Draw rules (`u4-draw-rules`)

**Description.** The rules around starting the draw.

**Boundaries.** Draw and Event, with Pages for the draw bar and dialog.

**Responsibilities (what it builds).**
- C-07 Draw bar: disabled below 3 people with the reason in text (FR5.1).
- C-04 Start the draw confirmation with the AC4.2.1 wording; Cancel and Escape change nothing (FR5.2).
- The draw runs once even if confirmed twice from two devices; a join at the same moment ends either in the draw or refused (FR5.6, NFR10).
- The locked organizer view: "The draw has started. Everything is locked." and no list of matches (its share of FR5.5, NFR1).
- The draw bar's non-fixed layout on short windows and at 200% zoom (accessibility checklist A11b).

## U5 Links and recovery (`u5-links-and-recovery`)

**Description.** Getting back in when a link is lost.

**Boundaries.** Access and Guests, with Pages for the lookup and the hosting-computer page.

**Responsibilities (what it builds).**
- C-06 Guest picker on the organizer page and the personal-link dialog with its warning, before and after the draw (FR7.1, NFR1).
- The hosting-computer check: the organizer page opens without the link only for requests made on the hosting computer to its own local address with no sign of forwarding, and offers "Show organizer link" (FR2.5, ADR-004).
- The start-up message that prints the organizer link in the owner's terminal (ADR-004).
- A test that a request through the guest route never passes the hosting-computer check (AC6.2.2, ADR-004).

## Likely Repos

This work records no separate repos; all Units change the one project repository.
