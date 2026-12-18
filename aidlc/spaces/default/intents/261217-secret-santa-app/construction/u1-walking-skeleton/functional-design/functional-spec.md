# Functional Specification: U1 Walking skeleton

Implements, from `inception/user-stories/stories.md`: US1.1, US1.2, US2.2, US2.4, US4.3, US5.1 and US6.4, plus U1's share of US4.4 (the lock, and refusing join and draw once drawn). Inputs: `inception/units-generation/unit-of-work.md`, `unit-of-work-story-map.md`, `inception/requirements-analysis/requirements.md`, `inception/domain-design/components.md`, `inception/contract-design/contract-summary.md`, `inception/refined-mockups/` and `functional-design-questions.md` (Q1-Q4). `entities.md` holds the data shapes and `rules.md` the decisions; this file is the source of truth for the ordered steps and state changes.

## Scope of the skeleton

The thinnest end-to-end path: the organizer creates the event, a guest on their own device joins, the draw runs and the guest sees their match. Not in U1: the one-event start-page message (U2), editing questions (U2; tests seed questions), editing or withdrawing an entry (U3), the at-least-3 rule and the draw dialog (U4), re-sharing and the host-only page (U5).

## Configuration

| Value | Set | Used by | Rule |
|-------|-----|---------|------|
| Public base address | When the app starts | Every full link | BR2.4; the app does not start without it |
| Data store location | When the app starts | All storing blocks | Chosen in NFR Requirements |
| Error log location | When the app starts | Pages | BR5.7 |

## Workflows

### WF1 Start the app

1. Read the configuration; if the public base address is missing, stop with a message naming it (BR2.4).
2. Open the data store; if it cannot be opened, stop with a message (no personal data in it).
3. Start answering requests. (The start-up message with the organizer link comes in U5.)

### WF2 Create the event (US1.1, US1.2)

1. `GET /` shows S1 with Event name, Gift expectations (optional) and "Do you take part?" (Yes/No).
2. `POST /events` with the form.
3. Event block trims the values and checks BR1.1 and BR1.2; Pages checks a take-part choice was made.
4. On any failure: 400, S1 re-shown with field messages, the summary at the top and every typed value (BR5.3); a missing take-part choice shows "Error: Choose whether you take part."
5. In one transaction (BR1.3): if an Event already exists, 409 event-exists and S1 re-shown with "An event is already set up." (U2 replaces this with S8); otherwise Event created with status open and a fresh `eventId` (BR2.1); Access creates the organizer secret.
6. 303 to `/o/{organizerSecret}`.
7. S2 shows the event name and "Your links": organizer link and event link, each with Copy, and the keep-private note (BR5.4). The plain Start the draw button sits below (WF6). In U1 an organizer who chose Yes takes part only after joining through the event link like any guest; S2's "You haven't joined yet" status comes in U2 (AC1.7.1).

### WF3 Open the event page (US2.2)

1. `GET /e/{eventId}`. If no event exists or the value is not the current `eventId`: S7a (BR2.3).
2. If status is drawn: the page says "The draw has started, so joining is closed. Already joined? Open your personal link to see your match." with no form (U1 builds this text with the lock; U3 owns its tests for US2.6).
3. Otherwise S3: event name, gift expectations and the join form: Your name, Your email, then every question in position order, with "(optional)" after optional ones.

### WF4 Join (US2.2, US2.4)

1. `POST /e/{eventId}/join`; the Join button reads "Joining…" and is disabled while waiting (BR5.2).
2. If status is drawn, refuse first (BR1.5, 409), whatever the input. Otherwise Guests checks BR3.1-BR3.3 against the stored questions. (The 20-guest cap and its message come in U3.)
3. On invalid: 400, S3 re-shown with field messages, the summary and every typed value (BR5.3).
4. In one transaction: if status is drawn, refuse (BR1.5, 409); if the email key exists, refuse (BR3.5, 409); otherwise store the Guest, the Answers and the personal secret (BR3.4).
5. 303 to `/p/{personalSecret}/welcome`.
6. S4: "You're in, <name>!", the personal link with Copy, the advice to save it and "If you lose it, the organizer can send it again — and could then see who you're buying for." (BR5.4), and "Go to my entry".

A second press of the same form reaches step 4 after the first has committed, finds the email key and is refused; the guest exists once (AC2.2.5).

### WF5 Open a personal link (US5.1)

1. `GET /p/{secret}`; Access resolves the secret. Not a guest secret: S7a (BR2.2).
2. If status is open: read-only entry (BR5.5).
3. If status is drawn: Draw returns `matchFor(guestId)` and S6 shows "You are buying for: <name>", the gift expectations, "<name>'s answers" with each question and its answer or "(No answer)", and "Keep it secret!" (BR4.4). No other match is read.
4. `GET /p/{secret}/welcome` shows S4 again for a guest secret; otherwise S7a.

### WF6 Start the draw (US4.3; core of FR5.5, FR5.6)

1. On S2 the organizer presses Start the draw (`POST /o/{organizerSecret}/draw`); it reads "Starting…" while waiting.
2. In one transaction (BR4.3): status drawn → 409 already-drawn; fewer than 2 guests → 409 too-few; otherwise list every Guest, call `computeMatches(ids, random)` with the secure random source, store one Match per giver and lock the event.
3. 303 to `/o/{organizerSecret}`; S2 now shows "The draw has started." and no matches (BR5.8). (U4 adds the locked wording, the dialog and the at-least-3 rule.)

`computeMatches` (BR4.1, BR4.2), pure and given its randomness:

```
computeMatches(ids, random):
  require length(ids) >= 2
  repeat up to 1000 times:
    order = shuffle(ids, random)      # uniform shuffle driven only by random
    if no i with order[i] == ids[i]:
      return [(ids[i] gives to order[i]) for each i]
  fail                                # broken or fixed random source
```

### WF7 Unknown link (US6.4)

1. Any address under `/o/`, `/p/` or `/e/` that resolves to nothing, or to the wrong kind (BR2.2, BR2.3), and any unlisted address, answers 404 with the one S7a page.

### WF8 Unexpected fault

1. Any fault answers 500 with "Something went wrong. Try again." and logs without personal data or secrets (BR5.7); the transaction is rolled back, so the old state stays.

## State Machines

### Event status

```mermaid
stateDiagram-v2
  [*] --> open: create event (BR1.3)
  open --> drawn: runDraw stores matches and locks (BR4.3)
  drawn --> drawn: join or draw again refused (BR1.5)
```

Text fallback: an event starts open; the draw moves it to drawn in the same step as storing the matches; nothing moves it back. Deleting the event (U2) removes it from either state.

### Personal LinkSecret

```mermaid
stateDiagram-v2
  [*] --> guest: join (BR3.4)
  guest --> removed: removeGuest (BR2.6)
```

Text fallback: a personal secret is created as kind guest when the guest joins and becomes a removed marker when the guest is removed (used by U2 and U3).

## Entity-Relationship View (derived from entities.md)

```mermaid
erDiagram
  EVENT ||--o{ QUESTION : has
  EVENT ||--o{ GUEST : has
  GUEST ||--o{ ANSWER : gives
  QUESTION ||--o{ ANSWER : "is answered by"
  GUEST ||--o| MATCH : "gives in"
  GUEST ||--o| MATCH : "receives in"
  GUEST ||--|| LINKSECRET : "is opened by"
```

Text fallback: one Event has up to 20 Questions and up to 20 Guests; each Guest gives up to one Answer per Question; after the draw each Guest gives in one Match and receives in one Match; each Guest has one personal LinkSecret; the organizer LinkSecret belongs to no Guest.

## Rules Summary (derived from rules.md)

- Event: name 1-60 and expectations up to 2,000 (BR1.1, BR1.2); create in one transaction (BR1.3); open to drawn once (BR1.4); join and draw refused once drawn (BR1.5).
- Access: 128-bit independent secrets and eventId (BR2.1); a secret opens only its own kind (BR2.2); one identical S7a (BR2.3); links from one base address (BR2.4); no caching, referrer or logged secrets (BR2.5); removed markers (BR2.6).
- Guests: name, email and answers validated (BR3.1-BR3.3); join in one transaction (BR3.4); one email key once (BR3.5); removing a guest (BR3.6).
- Draw: derangement (BR4.1), uniform and repeatable from the passed-in randomness (BR4.2), stored and locked once (BR4.3), only the giver's match (BR4.4).
- Pages: plain text (BR5.1), Post/Redirect/Get (BR5.2), errors with typed text kept (BR5.3), links with Copy (BR5.4), entry before and match after the draw (BR5.5), keyboard (BR5.6), plain fault page (BR5.7), no matches on the organizer page after the draw (BR5.8).

## Skeleton Verification

The skeleton is shown working when, with the app running on the owner's computer: the organizer creates the event on S1; a guest on another device opens the event link through the guest route, joins and sees S4; the organizer starts the draw (with at least 2 people); and the guest's personal link shows S6 with their recipient. The exact verification command is chosen in Construction.
