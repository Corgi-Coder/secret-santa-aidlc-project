# Contract Summary: Secret Santa Web App

Inputs: `inception/units-generation/unit-of-work.md` and `unit-of-work-dependency.md` (U1-U5, one app, U2-U5 depend on U1), `inception/domain-design/components.md` and `decisions.md` (Event, Guests, Draw, Access, Pages; ADR-001 to ADR-006), `inception/requirements-analysis/requirements.md`, `inception/refined-mockups/` (S1-S8) and the answers in `contract-design-questions.md` (Q1-Q4). No technology is chosen here; the specs below describe shapes and rules that any stack chosen later must meet.

## Contracts

| # | Provider Unit | Consumer | Mechanism | Owner |
|---|---------------|----------|-----------|-------|
| C1 | U1 (extended by U2-U5) | External: guests' and the organizer's web browsers | HTTP: web pages, forms and small background JSON requests (Q1) | U1 |
| C2 | U1 | U2, U3, U4, U5 | In-program function calls between the five building blocks (shared model) | U1 |
| C3 | U1 | U1-U5 (through the blocks that own each record) | Shared data store schema | U1 |

## Cross-Cutting Rules (all contracts)

- **Plain text (NFR3).** Every typed value crosses every boundary as an exact string and is inserted into pages as text, never as markup, code or a selector.
- **Secrets (NFR2, NFR11).** Organizer and personal secrets appear only in the path of a web address. Every response from an address carrying a secret sends `Referrer-Policy: no-referrer` and `Cache-Control: no-store`. Secrets are never written to the error log; logged addresses replace a secret with `***`.
- **Errors (Q3).** Exactly four kinds, everywhere:

| Kind | Meaning | HTTP status | Page behaviour | Background JSON |
|------|---------|-------------|----------------|-----------------|
| `invalid` | Input breaks a rule | 400 | Same page re-shown with the field messages and error summary; typed text kept | `{ "error": "invalid", "fields": [{ "field", "message" }] }` |
| `not-found` | Unknown, mistyped, revoked or deleted link, or the host-only page from another device | 404 | The S7a page, byte-for-byte identical for every case (FR8.1) | `{ "error": "not-found" }` |
| `not-allowed` | Allowed in general but not now: locked by the draw, event full, email taken, fewer than 3 people, draw already run | 409 | Same page re-shown with the matching message from the mockups, reloaded into the current state | `{ "error": "not-allowed", "reason": "drawn" \| "full" \| "email-taken" \| "too-few" \| "already-drawn" \| "event-exists", "message" }` |
| `failed` | Anything unexpected | 500 | A plain "Something went wrong. Try again." page with no details | `{ "error": "failed" }` |

- **No automatic retries (Q3).** Neither side retries; the person presses again. Pressing again is safe: joins refuse a duplicate email, the draw refuses a second run, and autosaves overwrite with the same value (NFR10).
- **Simultaneous actions (NFR10).** Every request that changes data runs inside one data-store transaction (ADR-005); two requests act as if one ran after the other.

## C1 Web Addresses (browser ↔ app)

Pages follow Post/Redirect/Get: a successful form sends the browser to the page that shows the result, so reloading never repeats an action. Background requests (autosave, dialogs, copy lookups) use JSON. The "Added by" note on each path shows which Unit adds it.

```yaml
openapi: 3.0.3
info:
  title: Secret Santa web addresses (C1)
  version: '0'            # not versioned (Q4); changes ship with their code
  description: Pages, forms and background JSON requests used by browsers. Owner U1.
paths:
  /:
    get:
      summary: Start page — S1 Create event, or S8 Event already set up (FR1.3)
      description: Added by U1 (S1); U2 adds S8.
      responses:
        '200': { description: HTML page }
  /events:
    post:
      summary: Create the event (FR1.1, FR1.2) — added by U1
      requestBody:
        content:
          application/x-www-form-urlencoded:
            schema: { $ref: '#/components/schemas/CreateEventForm' }
      responses:
        '303': { description: Redirect to /o/{organizerSecret} }
        '400': { description: S1 re-shown with field messages (invalid) }
        '409': { description: An event already exists (not-allowed, event-exists) }
  /o/{organizerSecret}:
    parameters: [ { $ref: '#/components/parameters/OrganizerSecret' } ]
    get:
      summary: S2 Organizer page — added by U1; sections added by U2, U4, U5
      responses:
        '200': { description: HTML page }
        '404': { description: S7a }
  /o/{organizerSecret}/expectations:
    parameters: [ { $ref: '#/components/parameters/OrganizerSecret' } ]
    patch:
      summary: Autosave gift expectations (FR2.1) — added by U2
      requestBody:
        content:
          application/json:
            schema: { type: object, required: [value], properties: { value: { type: string, maxLength: 2000 } } }
      responses:
        '200': { description: Saved; body echoes the stored value }
        '400': { $ref: '#/components/responses/Invalid' }
        '404': { $ref: '#/components/responses/NotFound' }
        '409': { $ref: '#/components/responses/NotAllowed' }
  /o/{organizerSecret}/questions:
    parameters: [ { $ref: '#/components/parameters/OrganizerSecret' } ]
    post:
      summary: Add a question once its wording is first saved (FR2.2) — added by U2
      requestBody:
        content:
          application/json:
            schema: { $ref: '#/components/schemas/QuestionInput' }
      responses:
        '201': { description: Created; body is the Question }
        '400': { $ref: '#/components/responses/Invalid' }
        '409': { $ref: '#/components/responses/NotAllowed' }
  /o/{organizerSecret}/questions/{questionId}:
    parameters:
      - { $ref: '#/components/parameters/OrganizerSecret' }
      - { name: questionId, in: path, required: true, schema: { type: string } }
    patch:
      summary: Autosave a question's wording or required flag (FR2.2) — added by U2
      requestBody:
        content:
          application/json:
            schema: { $ref: '#/components/schemas/QuestionPatch' }
      responses:
        '200': { description: Saved; body is the Question }
        '400': { $ref: '#/components/responses/Invalid' }
        '404': { $ref: '#/components/responses/NotFound' }
        '409': { $ref: '#/components/responses/NotAllowed' }
    delete:
      summary: Delete a question and its answers after confirmation (FR2.2, AC1.5.3) — added by U2
      responses:
        '204': { description: Deleted }
        '404': { $ref: '#/components/responses/NotFound' }
        '409': { $ref: '#/components/responses/NotAllowed' }
  /o/{organizerSecret}/take-part:
    parameters: [ { $ref: '#/components/parameters/OrganizerSecret' } ]
    put:
      summary: Set whether the organizer takes part; No after joining removes their entry (FR2.4, ADR-006) — added by U2
      requestBody:
        content:
          application/json:
            schema: { type: object, required: [takingPart], properties: { takingPart: { type: boolean } } }
      responses:
        '200': { description: Saved; body is { takingPart, joined } }
        '404': { $ref: '#/components/responses/NotFound' }
        '409': { $ref: '#/components/responses/NotAllowed' }
  /o/{organizerSecret}/join:
    parameters: [ { $ref: '#/components/parameters/OrganizerSecret' } ]
    get:
      summary: Join form in organizer mode (ADR-006) — added by U2
      responses:
        '200': { description: HTML page (S3 form) }
        '404': { description: S7a }
    post:
      summary: Join as the organizer; the Guest is marked as organizer — added by U2
      requestBody:
        content:
          application/x-www-form-urlencoded:
            schema: { $ref: '#/components/schemas/JoinForm' }
      responses:
        '303': { description: Redirect to /p/{personalSecret}/welcome }
        '400': { description: Form re-shown (invalid) }
        '409': { description: Form re-shown (not-allowed) }
  /o/{organizerSecret}/draw:
    parameters: [ { $ref: '#/components/parameters/OrganizerSecret' } ]
    post:
      summary: Run the draw once and lock the event (FR5.3-FR5.6) — added by U1; U4 adds the at-least-3 rule and the confirmation dialog
      responses:
        '303': { description: Redirect to /o/{organizerSecret} showing the locked view }
        '404': { description: S7a }
        '409': { description: Organizer page re-shown (not-allowed: too-few or already-drawn) }
  /o/{organizerSecret}/guests/{guestId}/link:
    parameters:
      - { $ref: '#/components/parameters/OrganizerSecret' }
      - { name: guestId, in: path, required: true, schema: { type: string } }
    get:
      summary: A guest's personal link for re-sharing (FR7.1) — added by U5
      responses:
        '200':
          description: The link
          content:
            application/json:
              schema: { type: object, properties: { name: { type: string }, link: { type: string } } }
        '404': { $ref: '#/components/responses/NotFound' }
  /o/{organizerSecret}/delete:
    parameters: [ { $ref: '#/components/parameters/OrganizerSecret' } ]
    post:
      summary: Delete the event and everything in it after confirmation (FR2.6) — added by U2
      responses:
        '303': { description: Redirect to / }
        '404': { description: S7a }
  /organizer:
    get:
      summary: Host-only organizer page without the link (FR2.5, ADR-004) — added by U5
      description: Answers 200 only when Access decides the request was made on the hosting computer to its own local address with no sign of forwarding; otherwise the identical S7a page.
      responses:
        '200': { description: HTML page with "Show organizer link" }
        '404': { description: S7a }
  /e/{eventId}:
    parameters: [ { name: eventId, in: path, required: true, schema: { type: string } } ]
    get:
      summary: S3 Event page (FR3.1, FR3.6) — added by U1; U3 adds the count, full and closed states
      responses:
        '200': { description: HTML page }
        '404': { description: S7a }
  /e/{eventId}/join:
    parameters: [ { name: eventId, in: path, required: true, schema: { type: string } } ]
    post:
      summary: Join the event (FR3.2-FR3.5) — added by U1; U3 adds duplicate-email and full rules
      requestBody:
        content:
          application/x-www-form-urlencoded:
            schema: { $ref: '#/components/schemas/JoinForm' }
      responses:
        '303': { description: Redirect to /p/{personalSecret}/welcome }
        '400': { description: S3 re-shown with field messages (invalid) }
        '404': { description: S7a }
        '409': { description: S3 re-shown (not-allowed: drawn, full, email-taken) }
  /p/{personalSecret}:
    parameters: [ { $ref: '#/components/parameters/PersonalSecret' } ]
    get:
      summary: S5 My entry before the draw (U3), S6 My match after it (U1), S7b if withdrawn (U3)
      responses:
        '200': { description: HTML page }
        '404': { description: S7a }
  /p/{personalSecret}/welcome:
    parameters: [ { $ref: '#/components/parameters/PersonalSecret' } ]
    get:
      summary: S4 You're in, shown after joining (FR3.4) — added by U1
      responses:
        '200': { description: HTML page }
        '404': { description: S7a }
  /p/{personalSecret}/fields/{field}:
    parameters:
      - { $ref: '#/components/parameters/PersonalSecret' }
      - { name: field, in: path, required: true, schema: { type: string, description: "name | email | answer-{questionId}" } }
    patch:
      summary: Autosave one field of a guest's entry (FR4.1) — added by U3
      requestBody:
        content:
          application/json:
            schema: { type: object, required: [value], properties: { value: { type: string, maxLength: 1000 } } }
      responses:
        '200': { description: Saved; body echoes the stored value }
        '400': { $ref: '#/components/responses/Invalid' }
        '404': { $ref: '#/components/responses/NotFound' }
        '409': { $ref: '#/components/responses/NotAllowed' }
  /p/{personalSecret}/withdraw:
    parameters: [ { $ref: '#/components/parameters/PersonalSecret' } ]
    post:
      summary: Withdraw after confirmation (FR4.2) — added by U3
      responses:
        '303': { description: Redirect to /p/{personalSecret} showing S7b }
        '404': { description: S7a }
        '409': { description: Entry re-shown (not-allowed, drawn) }
components:
  parameters:
    OrganizerSecret: { name: organizerSecret, in: path, required: true, schema: { type: string, description: 'At least 128 random bits, URL-safe text (NFR2)' } }
    PersonalSecret: { name: personalSecret, in: path, required: true, schema: { type: string, description: 'At least 128 random bits, URL-safe text (NFR2)' } }
  schemas:
    CreateEventForm:
      type: object
      required: [name, takingPart]
      properties:
        name: { type: string, minLength: 1, maxLength: 60, description: trimmed }
        giftExpectations: { type: string, maxLength: 2000 }
        takingPart: { type: string, enum: ['yes', 'no'] }
    JoinForm:
      type: object
      required: [name, email]
      properties:
        name: { type: string, minLength: 1, maxLength: 60 }
        email: { type: string, maxLength: 254, description: 'valid form; compared ignoring case and surrounding spaces' }
      additionalProperties: { type: string, maxLength: 1000, description: 'answer-{questionId}; required questions must be non-empty' }
    QuestionInput:
      type: object
      required: [text, required]
      properties:
        text: { type: string, minLength: 1, maxLength: 200 }
        required: { type: boolean }
    QuestionPatch:
      type: object
      properties:
        text: { type: string, minLength: 1, maxLength: 200 }
        required: { type: boolean }
    Error:
      type: object
      required: [error]
      properties:
        error: { type: string, enum: [invalid, not-found, not-allowed, failed] }
        fields: { type: array, items: { type: object, properties: { field: { type: string }, message: { type: string } } } }
        reason: { type: string, enum: [drawn, full, email-taken, too-few, already-drawn, event-exists] }
        message: { type: string }
  responses:
    Invalid: { description: invalid, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
    NotFound: { description: not-found, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
    NotAllowed: { description: not-allowed, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
```

## C2 Building-Block Functions (in-program)

Every function returns either its result or one of the error kinds above (`invalid`, `not-found`, `not-allowed`); unexpected faults surface as `failed`. Each block checks its own rules (components.md). Functions that change data are called inside a transaction opened by Pages (ADR-005). U1 builds every function marked U1; later Units add the others.

```yaml
shared-model: building-block-functions
owner: U1
event:
  - createEvent(name, giftExpectations, takingPart) -> Event            # U1; not-allowed event-exists (U2 adds the check)
  - getEvent() -> Event | none                                           # U1
  - isDrawn() -> boolean                                                 # U1
  - lock() -> ok                                                         # U1; not-allowed already-drawn
  - setGiftExpectations(text) -> Event                                   # U2; invalid, not-allowed drawn
  - listQuestions() -> Question[]                                        # U1 (seeded in U1 tests)
  - addQuestion(text, required) -> Question                              # U2; invalid, not-allowed drawn or 20 reached
  - updateQuestion(questionId, { text?, required? }) -> Question         # U2; invalid, not-found, not-allowed drawn
  - deleteQuestion(questionId) -> ok                                     # U2; caller also calls guests.removeAnswersFor
  - setTakingPart(boolean) -> Event                                      # U2; not-allowed drawn
  - deleteEvent() -> ok                                                  # U2; caller also clears guests, draw, access
guests:
  - join({ name, email, answers }, { asOrganizer? }) -> { guest, personalSecret }  # U1; U3 adds email-taken and full; U2 adds asOrganizer
  - getGuest(guestId) -> Guest                                           # U1
  - countGuests() -> number                                              # U1
  - listGuests() -> { guestId, name, email, isOrganizer }[]              # U1 (organizer page and draw only; never answers)
  - getAnswers(guestId) -> { questionId, text }[]                        # U1
  - unansweredRequired(guestId) -> questionId[]                          # U3
  - updateField(guestId, field, value) -> Guest                          # U3; invalid, not-allowed drawn or email-taken
  - removeGuest(guestId) -> ok                                           # U1; removes answers and revokes the personal secret; used by U2 and U3
  - removeAnswersFor(questionId) -> ok                                   # U2
  - organizerGuest() -> Guest | none                                     # U2
  - clearAll() -> ok                                                     # U2 (delete event)
draw:
  - computeMatches(participantIds, random) -> { giver, recipient }[]     # U1; pure; random passed in (FR5.4)
  - runDraw(random) -> ok                                                # U1; reads participants, stores matches, calls event.lock() in the same transaction; U4 adds too-few
  - matchFor(giverGuestId) -> { recipientName, giftExpectations, answers: { question, text | '(No answer)' }[] }  # U1; only this giver's match (NFR1)
  - clearAll() -> ok                                                     # U2 (delete event)
access:
  - createOrganizerSecret() -> secret                                    # U1
  - createPersonalSecret(guestId) -> secret                              # U1
  - resolve(secret) -> { kind: organizer } | { kind: guest, guestId } | { kind: removed } | none   # U1; removed added by U3
  - revokePersonalSecret(guestId) -> ok                                  # U1; leaves a "removed" marker (AC3.2.3)
  - personalSecretFor(guestId) -> secret                                 # U5
  - organizerSecret() -> secret                                          # U5 (start-up message, host-only page)
  - isHostRequest(requestFacts) -> boolean                               # U5; requestFacts = { remoteAddress, localAddress, forwardingHeadersPresent }
  - clearAll() -> ok                                                     # U2 (delete event); removes markers too, so old links become not-found
```

## C3 Stored Data

One data store, each block owning its own records (ADR-005). Field types and constraints are refined in Functional Design; shapes and ownership are fixed here.

```yaml
shared-schema: event-data-store
owner: U1
records:
  event:            # owned by Event; at most one row
    eventId: string
    name: string
    giftExpectations: string
    organizerTakesPart: boolean
    status: open | drawn
    createdAt: timestamp
  question:         # owned by Event
    questionId: string
    eventId: string
    text: string
    required: boolean
    position: integer
  guest:            # owned by Guests
    guestId: string
    eventId: string
    name: string
    email: string             # as typed (trimmed); comparison key = lower-cased
    emailKey: string          # unique; lower-cased, trimmed (FR3.3)
    isOrganizer: boolean      # at most one true (ADR-006)
    joinedAt: timestamp
  answer:           # owned by Guests
    answerId: string
    guestId: string
    questionId: string
    text: string
  match:            # owned by Draw; written once
    giverGuestId: string      # unique
    recipientGuestId: string  # unique
    drawnAt: timestamp
  linkSecret:       # owned by Access
    secret: string            # unique; at least 128 random bits
    kind: organizer | guest | removed
    subjectId: string | null  # guestId for guest and removed; null for organizer
    createdAt: timestamp
rules:
  - Every change runs in one transaction; two changes act as if one ran after the other (NFR7, NFR10).
  - Deleting the event removes every record of every kind, including removed markers (FR2.6, NFR8).
  - A stored-data change ships with an upgrade step run after the usual backup (Q4, team practices).
```

## Contract Ownership Rules

- **U1 owns C1, C2 and C3** (Q2). They live with the code and are updated in the same merge as the code that changes them.
- **Adding is safe.** Later Units may add addresses, fields, functions, record fields and error reasons. Readers ignore fields they do not know.
- **Changing or removing is a breaking change.** It is allowed only in the same piece of work that updates this contract and every test that uses the changed part; the full suite must pass in the done-check before the merge (team practices).
- **No version numbers** (Q4). The app starts as a whole, so all callers move together. Stored-data changes come with an upgrade step, run after the backup taken before every restart.

## Open Questions

| Contract | Question | Blocks |
|----------|----------|--------|
| C1 | Which facts about a request (address, forwarding headers) reach the app through the chosen guest route, so `isHostRequest` can be proven safe (ADR-004) | U5 |
| C3 | Which data store is used, and whether it gives one-after-another transactions (NFR10) | U1 |
| C1 | The exact format of a secret in a web address (length and alphabet), once the stack is chosen | U1 |
