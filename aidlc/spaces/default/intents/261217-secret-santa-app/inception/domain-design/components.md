# Components: Secret Santa Web App

Inputs: `inception/requirements-analysis/requirements.md` (FR1-FR8, NFR1-NFR13), `inception/user-stories/stories.md` (US1.1-US6.4), `inception/practices-discovery/team-practices.md`, `inception/refined-mockups/` (S1-S8) and the answers in `domain-design-questions.md` (Q1-Q4). Decisions are recorded in `decisions.md` (ADR-001 to ADR-006). The stack, deployment shape and guest access route are decided later.

## Component Catalogue

```yaml
components:
  - name: Event
    summary: The one event, its gift expectations, its questions, the organizer's take-part choice and whether the draw has happened.
    behaviour: >
      Holds at most one event (FR1.3). Name 1-60 characters, expectations up to 2,000, each question 1-200,
      at most 20 questions, all trimmed of surrounding spaces (NFR9). Every change is refused once the status
      is drawn (FR5.5); lock() moves the status from open to drawn exactly once and fails if already drawn (FR5.6).
      Editing a question's wording keeps its id so answers stay attached (FR2.2). Stores text exactly as typed;
      never interprets it (NFR3).
    responsibilities:
      - Create, read and delete the event (FR1.1, FR1.3, FR2.6)
      - Change gift expectations until the draw (FR2.1)
      - Add, edit, reorder, mark required/optional and delete questions until the draw (FR2.2)
      - Record and change whether the organizer takes part until the draw (FR2.4)
      - Own the open/drawn status and the one-way lock (FR5.5, FR5.6)
    depends_on: []
    dependents:
      - component: Guests
        interaction: reads the questions to validate answers, checks the draw status before any change
      - component: Draw
        interaction: locks the event in the same step that stores the matches
      - component: Pages
        interaction: shows and changes the event, expectations, questions and take-part choice
    external_dependencies:
      - name: Event data store
        kind: database
        purpose: keeps the event and its questions across restarts (NFR7)
    entities:
      - name: Event
        identifier: eventId
        attributes: [eventId, name, giftExpectations, organizerTakesPart, status, createdAt]
      - name: Question
        identifier: questionId
        attributes: [questionId, eventId, text, required, position]

  - name: Guests
    summary: Each person who joined, with their name, email and answers.
    behaviour: >
      Join needs a name (1-60), a valid email (up to 254) and an answer (up to 1,000) to every required question;
      optional answers may be blank (FR3.2, NFR9). Emails are compared ignoring case and surrounding spaces and a
      duplicate is refused (FR3.3). At most 20 guests (FR3.5). Joining, editing and withdrawing are refused once
      the event is drawn (FR3.6, FR5.5). Withdrawing removes the entry and its answers and revokes its personal
      link (FR4.2). Deleting a question removes its answers (FR2.2). A guest who joined through the organizer's
      own join route is marked as the organizer (FR2.4, ADR-006). Text is stored exactly as typed (NFR3).
    responsibilities:
      - Add a guest and issue their personal link through Access (FR3.2-FR3.5)
      - Show and change a guest's own entry until the draw (FR4.1)
      - Withdraw a guest (FR4.2)
      - Report the count, the names, and name-and-email for link lookup (FR2.3, FR3.1, FR7.1)
      - Report which required questions a guest has not answered (FR2.2)
      - List participants for the draw
    depends_on:
      - component: Event
        interaction: reads questions and limits, checks the draw status
        style: sync
      - component: Access
        interaction: creates and revokes each guest's personal link secret
        style: sync
    dependents:
      - component: Draw
        interaction: reads the participant list and recipients' answers
      - component: Pages
        interaction: joins, edits, withdraws and lists guests
    external_dependencies:
      - name: Event data store
        kind: database
        purpose: keeps guests and answers across restarts (NFR7)
    entities:
      - name: Guest
        identifier: guestId
        attributes: [guestId, eventId, name, email, isOrganizer, joinedAt]
        references:
          - entity: Event
            owned_by: Event
            relationship: each Guest belongs to the one Event
      - name: Answer
        identifier: answerId
        attributes: [answerId, guestId, questionId, text]
        references:
          - entity: Question
            owned_by: Event
            relationship: each Answer answers one Question

  - name: Draw
    summary: The matching logic and the stored matches.
    behaviour: >
      Needs at least 3 participants (FR5.1). Builds a derangement: every participant gives to exactly one other
      and receives from exactly one other, never themselves (FR5.3). The random source is passed in, so tests can
      fix it, and every valid set of matches is reachable (FR5.4, NFR12). The matching function is pure: it takes
      participant ids and a random source and returns pairs, with no storage or page code. Storing the matches and
      locking the event happen in one step; a second or simultaneous run finds the event already drawn and
      changes nothing (FR5.6, NFR10). Gives a giver only their own match (FR6.2, NFR1); never lists all matches.
    responsibilities:
      - Compute a fair derangement from injected randomness (FR5.3, FR5.4)
      - Run the draw once and lock the event in the same step (FR5.5, FR5.6)
      - Give one giver their recipient, the expectations and the recipient's answers (FR6.1, FR6.2)
    depends_on:
      - component: Guests
        interaction: reads the participant list and the recipient's name and answers
        style: sync
      - component: Event
        interaction: locks the event and reads expectations and questions for the match page
        style: sync
    dependents:
      - component: Pages
        interaction: starts the draw and shows a giver's match
    external_dependencies:
      - name: Event data store
        kind: database
        purpose: keeps the matches across restarts (NFR7)
      - name: Random source
        kind: other
        purpose: the operating system's secure random numbers, passed into the matching function
    entities:
      - name: Match
        identifier: giverGuestId
        attributes: [giverGuestId, recipientGuestId, drawnAt]
        references:
          - entity: Guest
            owned_by: Guests
            relationship: each Match links one giving Guest to one receiving Guest

  - name: Access
    summary: Every link secret and what it opens, plus the hosting-computer check.
    behaviour: >
      Creates the organizer secret and each personal secret with at least 128 bits from a secure random source,
      none derivable from another (NFR2). Resolves a secret to what it opens: the organizer page, one guest's
      entry, or nothing; an unknown secret gives the same answer as any other unknown link (FR8.1). The event
      link carries no secret and opens neither the organizer page nor an entry (NFR2). Revokes a guest's secret
      on withdrawal and every secret when the event is deleted (FR4.2, FR2.6). Treats a request as coming from
      the hosting computer only when it was made on that computer to its own local address and carries no sign
      of having been forwarded (FR2.5, ADR-004). Hands the organizer link to the start-up message. Never writes
      a secret to the error log (NFR11).
    responsibilities:
      - Create, resolve and revoke link secrets (FR1.2, FR3.4, FR4.2, FR2.6, FR8.1, NFR2)
      - Give back a guest's personal link for re-sharing (FR7.1)
      - Decide whether a request comes from the hosting computer (FR2.5)
      - Provide the organizer link for the start-up message (FR2.5, ADR-004)
    depends_on: []
    dependents:
      - component: Guests
        interaction: creates and revokes personal secrets
      - component: Pages
        interaction: resolves every incoming link, checks the hosting computer, shows links
    external_dependencies:
      - name: Event data store
        kind: database
        purpose: keeps secrets across restarts so links keep working (NFR7)
      - name: Random source
        kind: other
        purpose: the operating system's secure random numbers for secrets
    entities:
      - name: LinkSecret
        identifier: secret
        attributes: [secret, kind, subjectId, createdAt]
        references:
          - entity: Guest
            owned_by: Guests
            relationship: a personal LinkSecret opens one Guest's entry; an organizer LinkSecret refers to no Guest

  - name: Pages
    summary: The screens S1-S8 and the handling of each request, calling the other four blocks.
    behaviour: >
      Holds no business rules of its own: every rule above is checked inside its owning block. Turns each request
      into calls on the other blocks and shows the result. Actions that touch more than one block (join, withdraw,
      delete a question, stop taking part after joining, start the draw, delete the event) run inside one storage
      transaction so a failure leaves the old state or the new one, never a mix (NFR7, NFR10, ADR-005). Inserts
      every typed value as text, never as markup (NFR3). Shows only what each link may see: the organizer page
      never shows answers or matches (FR2.3, NFR1). Meets WCAG 2.1 AA and the device rules (NFR4, NFR5) as set out
      in the refined mockups. Logs errors without personal data or secrets (NFR11). Prints the organizer link at
      start-up (ADR-004).
    responsibilities:
      - Render S1-S8 with their states and messages (refined mockups)
      - Route each link through Access and refuse what it may not open (FR8.1, NFR2)
      - Coordinate multi-block actions in one transaction (ADR-005)
      - Print the organizer link at start-up and serve the host-only organizer page (FR2.5)
      - Log errors without personal data (NFR11)
    depends_on:
      - component: Event
        interaction: event, expectations, questions, take-part choice, status
        style: sync
      - component: Guests
        interaction: join, edit, withdraw, counts and lookups
        style: sync
      - component: Draw
        interaction: start the draw and show a giver's match
        style: sync
      - component: Access
        interaction: resolve links, check the hosting computer, show links
        style: sync
    dependents: []
    external_dependencies:
      - name: Error log
        kind: other
        purpose: a file on the owner's computer for errors without personal data (NFR11)
    entities: []
```

## Component Diagram

```mermaid
graph TD
  Pages -->|event, questions, take-part| Event
  Pages -->|join, edit, withdraw, lists| Guests
  Pages -->|start draw, show match| Draw
  Pages -->|resolve links, host check| Access
  Guests -->|questions, draw status| Event
  Guests -->|create and revoke personal secrets| Access
  Draw -->|participants, answers| Guests
  Draw -->|lock, expectations| Event
```

Text fallback: Pages calls Event, Guests, Draw and Access. Guests calls Event and Access. Draw calls Guests and Event. Event and Access call nothing. There are no cycles.

## Component Summary

| Component | Purpose | Depends On | Dependents | Entities Owned |
|-----------|---------|------------|------------|----------------|
| Event | The event, expectations, questions, take-part choice, draw status | — | Guests, Draw, Pages | Event, Question |
| Guests | Entries and answers | Event, Access | Draw, Pages | Guest, Answer |
| Draw | Pure matching logic and stored matches | Guests, Event | Pages | Match |
| Access | Link secrets and the hosting-computer check | — | Guests, Pages | LinkSecret |
| Pages | Screens and request handling | Event, Guests, Draw, Access | — | — |

## Entity Ownership

| Entity | Owning Component | Identifier | Attributes | References |
|--------|------------------|------------|------------|------------|
| Event | Event | eventId | eventId, name, giftExpectations, organizerTakesPart, status, createdAt | — |
| Question | Event | questionId | questionId, eventId, text, required, position | — |
| Guest | Guests | guestId | guestId, eventId, name, email, isOrganizer, joinedAt | Event (Event) |
| Answer | Guests | answerId | answerId, guestId, questionId, text | Question (Event) |
| Match | Draw | giverGuestId | giverGuestId, recipientGuestId, drawnAt | Guest (Guests) |
| LinkSecret | Access | secret | secret, kind, subjectId, createdAt | Guest (Guests) |

## External Dependencies

| Component | Dependency | Kind | Purpose |
|-----------|-----------|------|---------|
| Event | Event data store | database | Event and questions survive restarts |
| Guests | Event data store | database | Guests and answers survive restarts |
| Draw | Event data store | database | Matches survive restarts |
| Draw | Random source | other | Secure random numbers passed into the matching function |
| Access | Event data store | database | Secrets survive restarts |
| Access | Random source | other | Secure random numbers for secrets |
| Pages | Error log | other | Errors recorded without personal data |

All four storing blocks share one data store, each owning its own records; the store must support a transaction spanning them (ADR-005). Its technology is chosen in the NFR and infrastructure stages, with the owner's yes.

## Rationale

| Component | Why it is a separate building block |
|-----------|-------------------------------------|
| Event | Owns the organizer's settings and the one-way draw status; changes for organizer features |
| Guests | Owns personal data (names, emails, answers) and its validation; changes for guest features |
| Draw | Distinct concern: a pure, randomness-injected algorithm the team tests on its own (NFR12); owns the secret matches (NFR1) |
| Access | Distinct security concern: one place creates, checks and deletes every secret and decides the hosting-computer question (NFR2, FR2.5) |
| Pages | Distinct change rate: screens and wording change without touching rules; holds no rules |

**Alternatives Rejected**: three blocks (one Event block owning all stored data) was rejected in Q1 because personal data, secrets and matches would sit in one block with no boundary between them; secrets kept by each owner was rejected in Q2 because NFR2 would then be enforced in two places; matches stored on each guest's entry was rejected in Q3 because it would mix the secret matches into the guest data the organizer page reads. Details are in `decisions.md`.
