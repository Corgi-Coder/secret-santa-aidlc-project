# Entities: U1 Walking skeleton

Inputs: `inception/domain-design/components.md` (entity ownership), `inception/contract-design/contract-summary.md` (C3 stored data), `inception/requirements-analysis/requirements.md` (NFR2, NFR9) and `functional-design-questions.md` (Q1-Q4). U1 creates every record kind in the store; later Units add behaviour, not new records. Technology-agnostic: "text" means a string of Unicode characters, counted as characters a person sees.

```yaml
entities:
  - name: Event
    owner: Event
    description: The one Secret Santa event (FR1.1, FR1.3). At most one exists.
    identifier: eventId
    attributes:
      - { name: eventId, type: text, required: true, unique: true, constraints: "random, at least 128 bits from the secure random source, URL-safe; made at creation (Q1); not a secret (NFR2)" }
      - { name: name, type: text, required: true, min: 1, max: 60, constraints: "trimmed of surrounding spaces; stored exactly as typed otherwise (NFR3, NFR9)" }
      - { name: giftExpectations, type: text, required: false, default: "", max: 2000, constraints: "trimmed; stored exactly as typed" }
      - { name: organizerTakesPart, type: boolean, required: true }
      - { name: status, type: enum, required: true, allowed: [open, drawn], default: open, constraints: "one-way: open to drawn only (FR5.5, FR5.6)" }
      - { name: createdAt, type: timestamp, required: true }
    entity_constraints:
      - At most one Event record exists (FR1.3).
    relationships:
      - { to: Question, cardinality: "1 to 0..20", direction: "Event has Questions" }
      - { to: Guest, cardinality: "1 to 0..20", direction: "Event has Guests" }

  - name: Question
    owner: Event
    description: A question the organizer asks guests. In U1 questions are only read; tests seed them (U2 builds the editor).
    identifier: questionId
    attributes:
      - { name: questionId, type: text, required: true, unique: true, constraints: "random, made by the app" }
      - { name: eventId, type: reference, required: true, references: Event.eventId }
      - { name: text, type: text, required: true, min: 1, max: 200, constraints: "trimmed" }
      - { name: required, type: boolean, required: true }
      - { name: position, type: integer, required: true, min: 1, constraints: "unique within the event; questions are listed in ascending position" }
    entity_constraints:
      - At most 20 Questions per Event (NFR9).
    relationships:
      - { to: Answer, cardinality: "1 to 0..20", direction: "Question is answered by Answers" }

  - name: Guest
    owner: Guests
    description: A person who joined the event (FR3.2).
    identifier: guestId
    attributes:
      - { name: guestId, type: text, required: true, unique: true, constraints: "random, made by the app; never shown in a page address" }
      - { name: eventId, type: reference, required: true, references: Event.eventId }
      - { name: name, type: text, required: true, min: 1, max: 60, constraints: "trimmed" }
      - { name: email, type: text, required: true, max: 254, constraints: "trimmed; valid email form; kept as typed" }
      - { name: emailKey, type: text, required: true, unique: true, constraints: "email trimmed and lower-cased (FR3.3); the store refuses a second equal key" }
      - { name: isOrganizer, type: boolean, required: true, default: false, constraints: "always false in U1; U2 sets it (ADR-006); at most one true" }
      - { name: joinedAt, type: timestamp, required: true }
    entity_constraints:
      - At most 20 Guests per Event (FR3.5; the refusal and its message come in U3).
    relationships:
      - { to: Answer, cardinality: "1 to 0..20", direction: "Guest gives Answers" }
      - { to: LinkSecret, cardinality: "1 to 1", direction: "Guest is opened by one personal LinkSecret" }
      - { to: Match, cardinality: "1 to 0..1 as giver, 1 to 0..1 as recipient", direction: "Guest gives in one Match and receives in one Match after the draw" }

  - name: Answer
    owner: Guests
    description: A guest's answer to one question.
    identifier: answerId
    attributes:
      - { name: answerId, type: text, required: true, unique: true }
      - { name: guestId, type: reference, required: true, references: Guest.guestId }
      - { name: questionId, type: reference, required: true, references: Question.questionId }
      - { name: text, type: text, required: true, max: 1000, constraints: "trimmed; may be empty only for an optional question" }
    entity_constraints:
      - One Answer per (guestId, questionId) pair.
      - An empty optional answer is stored as an empty text, so "(No answer)" and a missing Answer read the same (FR6.1).

  - name: Match
    owner: Draw
    description: Who one giver buys for. Written once, in the draw's transaction (ADR-003).
    identifier: giverGuestId
    attributes:
      - { name: giverGuestId, type: reference, required: true, unique: true, references: Guest.guestId }
      - { name: recipientGuestId, type: reference, required: true, unique: true, references: Guest.guestId, constraints: "never equal to giverGuestId (FR5.3)" }
      - { name: drawnAt, type: timestamp, required: true }
    entity_constraints:
      - Matches exist only when Event.status is drawn, and then every Guest appears once as giver and once as recipient (FR5.3).

  - name: LinkSecret
    owner: Access
    description: A secret in a link and what it opens (NFR2).
    identifier: secret
    attributes:
      - { name: secret, type: text, required: true, unique: true, constraints: "at least 128 bits from the secure random source, URL-safe; independent of every other secret (NFR2)" }
      - { name: kind, type: enum, required: true, allowed: [organizer, guest, removed] }
      - { name: subjectId, type: reference, required: false, references: Guest.guestId, constraints: "guestId for guest and removed; empty for organizer" }
      - { name: createdAt, type: timestamp, required: true }
    entity_constraints:
      - Exactly one organizer LinkSecret while the Event exists.
      - At most one guest LinkSecret per Guest.
      - A removed marker keeps its secret but opens no entry (used from U3, AC3.2.3).
```

## Summary

Six records, the same shapes as contract C3. U1 creates the Event (with its random `eventId` and organizer secret), Guests with their Answers and personal secret, and the Matches. Question records exist from U1 but are only read; tests seed them until U2 adds the editor. Every text value is trimmed and otherwise stored exactly as typed. The one configuration value, the public base address for full links (Q2), is not stored data; it is set when the app starts (see `functional-spec.md`).
