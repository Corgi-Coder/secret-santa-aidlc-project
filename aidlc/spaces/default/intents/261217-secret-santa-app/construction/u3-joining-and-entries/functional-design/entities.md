# Entities: U3 Joining and entries

Inputs: `inception/domain-design/components.md` (entity ownership), `inception/contract-design/contract-summary.md` (C2 guests and access functions, C3 stored data), `inception/requirements-analysis/requirements.md` (FR3.1, FR3.3, FR3.5, FR3.6, FR4.1, FR4.2, FR5.5, NFR10), the records U1 created and U2 changed (as built in `src/store.js`), and `functional-design-questions.md` (Q1-Q3). U3 adds no new record kind, field, key or index: it changes Guest, Answer and LinkSecret rows that already exist, and reads Event. Technology-agnostic: "text" is a string of Unicode characters; limits count Unicode code points after trimming, as U1 and U2 do.

```yaml
entities:
  - name: Event
    owner: Event
    description: Read by U3 for its status and questions. U3 changes only organizerTakesPart, and only when the organizer withdraws from their own entry (Q1).
    identifier: eventId
    attributes:
      - { name: status, type: enum, required: true, allowed: [open, drawn], constraints: "U3 refuses every change once drawn (FR5.5)" }
      - { name: organizerTakesPart, type: boolean, required: true, constraints: "set to false when the organizer's own Guest withdraws (Q1)" }
    entity_constraints:
      - At most one Event exists (as built).

  - name: Guest
    owner: Guests
    description: One person in the event. U3 adds the limit of 20, edits name and email from the entry page, and withdraws.
    identifier: guestId
    attributes:
      - { name: name, type: text, required: true, min: 1, max: 60, constraints: "trimmed; editable until the draw (FR4.1)" }
      - { name: email, type: text, required: true, max: 254, constraints: "trimmed; shape like name@example.com; editable until the draw (FR4.1)" }
      - { name: emailKey, type: text, required: true, unique: true, constraints: "trimmed and lower-cased email; changes with email; no two Guests share it (FR3.3)" }
      - { name: isOrganizer, type: boolean, required: true, constraints: "unchanged by U3" }
    entity_constraints:
      - At most 20 Guests exist, the organizer's own Guest included (FR3.5).
      - A Guest is removed together with all their Answers, and their personal LinkSecret becomes a removed marker, in one transaction (FR4.2).
      - No Guest is added, changed or removed once the Event is drawn (FR5.5).
    relationships:
      - { to: Answer, cardinality: "1 to 0..20", direction: "Guest has Answers" }
      - { to: LinkSecret, cardinality: "1 to 1", direction: "Guest has one personal secret" }

  - name: Answer
    owner: Guests
    description: A Guest's answer to one Question. U3 edits it from the entry page.
    identifier: answerId
    attributes:
      - { name: text, type: text, required: false, max: 1000, constraints: "trimmed; empty only for an optional Question; editable until the draw (FR4.1)" }
    entity_constraints:
      - One Answer per Guest and Question (unique pair, as built). Saving an answer to a Question the Guest has no Answer for yet (a Question added after they joined) creates that Answer; saving again replaces its text.

  - name: LinkSecret
    owner: Access
    description: A secret link. U3 reads the removed kind to show S7b.
    identifier: secret
    attributes:
      - { name: kind, type: enum, required: true, allowed: [organizer, guest, removed], constraints: "guest becomes removed on withdrawal (as built); a removed marker opens S7b, never an entry (FR4.2)" }
    entity_constraints:
      - A removed marker never turns back into a guest secret; joining again makes a new guest secret (AC3.2.4).
```

## Notes

- No stored-data change, so no upgrade step is needed (C3 rule).
- The count shown on S3 is the number of Guest rows; it includes the organizer when they joined.
