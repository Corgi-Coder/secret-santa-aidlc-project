# Entities: U2 Event setup

Inputs: `inception/domain-design/components.md` (entity ownership), `inception/contract-design/contract-summary.md` (C2 functions, C3 stored data), `inception/requirements-analysis/requirements.md` (FR1.3, FR2.1-FR2.4, FR2.6, NFR1, NFR8, NFR9), U1's `construction/u1-walking-skeleton/functional-design/entities.md` (the six records U1 created) and `functional-design-questions.md` (Q1-Q4). U2 adds no new record kind: it changes the records U1 created. Technology-agnostic: "text" is a string of Unicode characters; limits count Unicode code points after trimming, as U1 does.

```yaml
entities:
  - name: Event
    owner: Event
    description: The one event (FR1.3). U2 changes giftExpectations and organizerTakesPart until the draw, and deletes the Event with everything in it (FR2.6).
    identifier: eventId
    attributes:
      - { name: giftExpectations, type: text, required: false, default: "", max: 2000, constraints: "trimmed; changed by autosave until the draw (FR2.1)" }
      - { name: organizerTakesPart, type: boolean, required: true, constraints: "changed until the draw (FR2.4)" }
      - { name: status, type: enum, required: true, allowed: [open, drawn], constraints: "U2 changes nothing once drawn (FR5.5)" }
    entity_constraints:
      - At most one Event exists; while it exists, no second one can be created (FR1.3).
      - Deleting the Event deletes every Question, Guest, Answer, Match and LinkSecret in the same transaction (FR2.6).
    relationships:
      - { to: Question, cardinality: "1 to 0..20", direction: "Event has Questions" }

  - name: Question
    owner: Event
    description: A question the organizer writes for guests (FR2.2). U2 adds, edits and deletes Questions.
    identifier: questionId
    attributes:
      - { name: questionId, type: text, required: true, unique: true, constraints: "random, made by the app" }
      - { name: text, type: text, required: true, min: 1, max: 200, constraints: "trimmed; an edit keeps the questionId, so answers stay (AC1.5.2)" }
      - { name: required, type: boolean, required: true, constraints: "can change either way until the draw (Q2)" }
      - { name: position, type: integer, required: true, min: 1, constraints: "one more than the highest position in use when added; unchanged by deleting another question; questions are shown in ascending position and numbered 1..n" }
    entity_constraints:
      - At most 20 Questions per Event (FR2.2, NFR9).
      - A Question is stored only once its wording is non-empty; an empty new row on the page is never stored.
    relationships:
      - { to: Answer, cardinality: "1 to 0..20", direction: "Question is answered by Answers; deleting the Question deletes them (AC1.5.3)" }

  - name: Guest
    owner: Guests
    description: A person who joined. U2 reads names for the organizer page, creates the organizer's own Guest through the organizer-mode join (ADR-006) and removes it when the organizer stops taking part.
    identifier: guestId
    attributes:
      - { name: name, type: text, required: true, constraints: "shown on the organizer page in alphabetical order (Q1)" }
      - { name: isOrganizer, type: boolean, required: true, default: false, constraints: "true only for the Guest created through the organizer-mode join (ADR-006); at most one" }
      - { name: joinedAt, type: timestamp, required: true, constraints: "tiebreak for equal names (Q1)" }
    entity_constraints:
      - At most one Guest has isOrganizer true.

  - name: Answer
    owner: Guests
    description: A guest's answer to a question. U2 removes all Answers of a deleted Question and derives "unanswered required" questions for a guest (AC1.5.4).
    identifier: answerId
    attributes:
      - { name: text, type: text, required: true, max: 1000, constraints: "an empty text or a missing Answer both count as no answer" }
    entity_constraints:
      - A guest's unanswered required questions are the required Questions for which the guest has no Answer or an empty one (AC1.5.4, Q2).
```

## Summary

U2 adds no record kinds. It changes the Event's gift expectations and take-part choice, adds, edits and deletes Questions (deleting one removes its Answers), marks the organizer's own Guest when they join through the organizer page, derives each guest's unanswered required questions, and deletes the whole Event with every record in one transaction. After the draw it changes nothing except deleting the event.
