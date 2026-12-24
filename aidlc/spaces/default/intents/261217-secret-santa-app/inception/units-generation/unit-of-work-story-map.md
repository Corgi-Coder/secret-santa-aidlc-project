# Unit to Story Map

Inputs: `inception/user-stories/stories.md` (US1.1-US6.4), `unit-of-work.md` and the answers in `units-generation-questions.md`. Every story is assigned; every Unit has rows.

## Story Map

| Story | Unit ID | Directory | Notes |
|-------|---------|-----------|-------|
| US1.1 | U1 | u1-walking-skeleton | S1 Create event |
| US1.2 | U1 | u1-walking-skeleton | Your links, C-02 |
| US1.3 | U2 | u2-event-setup | S8 |
| US1.4 | U2 | u2-event-setup | Expectations autosave |
| US1.5 | U2 | u2-event-setup | C-03 Question editor |
| US1.6 | U2 | u2-event-setup | Who has joined |
| US1.7 | U2 | u2-event-setup | C-08, ADR-006 |
| US2.1 | U3 | u3-joining-and-entries | Joined count on S3 |
| US2.2 | U1 | u1-walking-skeleton | Join form, validation |
| US2.3 | U3 | u3-joining-and-entries | Duplicate email |
| US2.4 | U1 | u1-walking-skeleton | S4 You're in |
| US2.5 | U3 | u3-joining-and-entries | Full event |
| US2.6 | U3 | u3-joining-and-entries | Joining closed |
| US3.1 | U3 | u3-joining-and-entries | S5 My entry |
| US3.2 | U3 | u3-joining-and-entries | Withdraw, S7b |
| US4.1 | U4 | u4-draw-rules | C-07 Draw bar |
| US4.2 | U4 | u4-draw-rules | Draw confirmation |
| US4.3 | U1 | u1-walking-skeleton | Pure derangement |
| US4.4 | U2; U3; U4 | u2-event-setup; u3-joining-and-entries; u4-draw-rules | Cross-cutting, see below |
| US4.5 | U4 | u4-draw-rules | Run once |
| US5.1 | U1 | u1-walking-skeleton | S6 My match |
| US6.1 | U5 | u5-links-and-recovery | C-06 Guest picker |
| US6.2 | U5 | u5-links-and-recovery | Hosting-computer page |
| US6.3 | U2 | u2-event-setup | Delete event |
| US6.4 | U1 | u1-walking-skeleton | S7a Not found |

Reached through: every story is reached through the screens S1-S8 that its Unit builds (all Units are `service`).

## Cross-Unit Stories

| Story | Units | How it is split |
|-------|-------|-----------------|
| US4.4 Everything locks after the draw | U2, U3, U4 | AC4.4.1: U2 tests the refusal for expectations, questions and the take-part choice; U3 for joining, editing and withdrawing an entry; U4 for starting the draw again. AC4.4.2 (locked organizer view): U4. U1 builds the lock itself and refuses joining and drawing again. |
| NFR3, NFR4, NFR5, NFR11 | all | Every Unit applies them to what it builds |
| NFR10 Simultaneous actions | U1, U3, U4 | U1 builds the transactions; U3 covers joins and double submits; U4 covers the draw |

## Screens and Components to Units

| Screen or component | Built by |
|---------------------|----------|
| Page frame, design tokens | U1 |
| S1 Create event | U1 |
| S2 Your links (C-02) | U1 |
| S2 Who has joined, Gift expectations (C-01), Questions (C-03), Take-part (C-08), After the party | U2 |
| S2 Draw bar (C-07), Start the draw dialog | U4 |
| S2 Lost a link? (C-06) and link dialog | U5 |
| S2 hosting-computer notice | U5 |
| S3 Event page: join form | U1 |
| S3 count, full, closed, hints and exact messages | U3 |
| S4 You're in | U1 |
| S5 My entry (C-01), Withdraw dialog | U3 |
| S6 My match | U1 |
| S7a Not found | U1 |
| S7b This entry was removed | U3 |
| S8 Event already set up | U2 |
| C-04 Confirm dialog, C-05 Status message | U1 builds the component; each Unit uses it |

## Implementation Order Within Each Unit

Test-first throughout (team practice: a failing test, then the code, then the whole suite green).

- **U1:** pure derangement and its tests → data store and transactions → Access secrets → create event → join → draw → match page → not-found page → guest route from another device.
- **U2:** one-event rule → expectations → question editor → who has joined → take-part choice and organizer join → delete event → locked view of these sections.
- **U3:** joined count → duplicate email → full event → closed after draw → My entry autosave → withdraw → simultaneous joins.
- **U4:** at-least-3 rule → confirmation → run once and simultaneous draw → locked organizer view → draw bar layout.
- **U5:** hosting-computer check and its guest-route test → start-up message → guest picker and link dialog.

## Coverage Check

All 25 stories are assigned. Every Unit has rows: U1 (7), U2 (7), U3 (7), U4 (4), U5 (2); US4.4 counts for U2, U3 and U4.
