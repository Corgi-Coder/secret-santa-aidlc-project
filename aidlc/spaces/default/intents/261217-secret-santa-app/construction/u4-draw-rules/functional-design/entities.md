# Entities: U4 Draw rules

Inputs: `inception/domain-design/components.md` (entity ownership), `inception/contract-design/contract-summary.md` (C2 draw and event functions, C3 stored data), `inception/requirements-analysis/requirements.md` (FR5.1, FR5.2, FR5.5, FR5.6, NFR10), the records U1 created (as built in `src/store.js`) and `functional-design-questions.md` (Q1). U4 adds no new record kind, field, key or index. It changes the rule for when Match rows may be written and reads Guest, Answer and Question to warn about missing answers.

```yaml
entities:
  - name: Event
    owner: Event
    description: Its status moves from open to drawn exactly once, in the same transaction that writes the Matches (as built).
    identifier: eventId
    attributes:
      - { name: status, type: enum, required: true, allowed: [open, drawn], constraints: "open → drawn once; never back (FR5.5, FR5.6)" }
    entity_constraints:
      - The draw is allowed only while status is open and at least 3 Guests exist (FR5.1).

  - name: Match
    owner: Draw
    description: One giver and one recipient, written once by the draw (as built).
    identifier: giverGuestId
    attributes:
      - { name: giverGuestId, type: text, required: true, unique: true, constraints: "a Guest at the moment of the draw" }
      - { name: recipientGuestId, type: text, required: true, unique: true, constraints: "a different Guest" }
    entity_constraints:
      - Matches exist for every Guest or for none; one set at most (FR5.6).
      - No Match is written with fewer than 3 Guests (FR5.1).

  - name: Guest
    owner: Guests
    description: Read by U4 for the count (at least 3) and for how many still have an unanswered required question (Q1).
    identifier: guestId
    entity_constraints:
      - Every Guest present when the draw commits gets exactly one Match; no Guest can be added after it (as built by U1 and U3).
```

## Notes

- No stored-data change, so no upgrade step is needed (C3 rule).
- "People who haven't answered every required question" is computed from the existing Question and Answer rows when the organizer page loads; it is not stored.
