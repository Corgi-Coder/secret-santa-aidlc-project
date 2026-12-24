# Architecture Decisions: Domain Design

Inputs: `inception/requirements-analysis/requirements.md`, `inception/user-stories/stories.md`, `inception/practices-discovery/team-practices.md` and the answers in `domain-design-questions.md` (Q1-Q4). Status of every ADR: Accepted on 2026-12-17, subject to the owner's approval of this stage.

## ADR-001: Five building blocks by job

**Context.** The app holds organizer settings, personal data, secret matches and link secrets, each with different rules and risks (NFR1, NFR2, NFR8). The team keeps pure logic apart from page code (team practices). One person builds it in two weeks, so the split must stay small.

**Decision.** Five blocks: Event, Guests, Draw, Access and Pages. Pages holds no business rules; each rule lives in the block that owns the data. (Q1 = A)

**Consequences.**
- Positive: each sensitive kind of data has one owner; Draw and Access can be tested alone; screens change without touching rules.
- Negative: more files and interfaces than a single block; actions spanning blocks need coordination (ADR-005).
- Neutral: how the blocks are packaged and deployed is decided in Units Generation.

**Alternatives Rejected.**
- Three blocks (one Event block owning all stored data, Draw, Pages): fewer pieces, but personal data, secrets and matches would share one block with no boundary, making NFR1 and NFR2 harder to check.
- One block: simplest, but breaks the team rule that pure logic stays apart from page code.

## ADR-002: Access owns every link secret

**Context.** Organizer and personal links carry secrets of at least 128 bits that must not be guessable or derivable (NFR2), must be revoked on withdrawal and deletion (FR4.2, FR2.6), must be shown again for re-sharing (FR7.1) and must never be logged (NFR11).

**Decision.** Access creates, resolves and revokes every secret; no other block stores or sees a raw secret. Every incoming link is resolved by Access before any page is chosen. (Q2 = A)

**Consequences.**
- Positive: NFR2 is enforced and tested in one place; an unknown link always gets the same not-found answer (FR8.1).
- Negative: Guests depends on Access to issue personal links; secrets are stored in readable form so they can be shown again (FR7.1), which relies on the data staying on the owner's computer (A6).
- Neutral: how secrets travel safely to guests is part of the guest access route, decided in Infrastructure Design.

**Alternatives Rejected.**
- Each owner keeps its own secret (Event the organizer one, Guests the personal ones): no extra block, but secret rules would be written and tested twice.
- Storing only a hash of each secret: safer at rest, but then the organizer could not re-share a lost link (FR7.1) or get the organizer link back (FR2.5).

## ADR-003: Draw owns the matches, written in one step with the lock

**Context.** Matches are the secret at the heart of the app (NFR1). The draw must run once even if started twice at the same moment (FR5.6, NFR10), and after it nothing may change (FR5.5).

**Decision.** Draw owns a Match record per giver. Its matching function is pure (participant ids and a random source in, pairs out; FR5.4, NFR12). Storing the matches and moving the event to drawn happen in one transaction; a run that finds the event already drawn does nothing. (Q3 = A)

**Consequences.**
- Positive: guest data never contains matches, so screens that read guests cannot leak them; the one-step lock makes double starts harmless.
- Negative: the match page needs data from three blocks (Draw, Guests, Event).
- Neutral: the random source used in production is the operating system's secure generator; tests pass a fixed one.

**Alternatives Rejected.**
- Each guest's entry stores whom they buy for: one fewer record, but matches would sit inside data the organizer page reads, and the lock would be separate from storing the matches.

## ADR-004: Recognising the hosting computer

**Context.** FR2.5 lets the organizer page open without the link on the hosting computer. The requirements review (R-01) found that a guest arriving through a tunnel or port forward could look like the host, since forwarded traffic can appear to come from the computer itself.

**Decision.** Both safeguards (Q4 = C):
1. At start-up the app prints the organizer link in the owner's terminal window.
2. The organizer page also opens without the link only when Access decides the request was made on the hosting computer to its own local address and shows no sign of having been forwarded. Infrastructure Design must show, with a test, that the chosen guest route can never pass this check.

**Consequences.**
- Positive: the owner always has a way back (the terminal) even if the local check must be switched off; the network check is narrow and testable.
- Negative: the local-only page depends on the guest route; if a route cannot be made to look non-local, the local-only page is switched off and the terminal message remains the way back.
- Neutral: AC6.2.2 (a guest without the link sees the not-found page) becomes a required test for the guest route.

**Alternatives Rejected.**
- Local-only check alone: relies entirely on the route being configured correctly, with no fallback.
- Terminal message alone: safest, but drops the page US6.2 describes.

## ADR-005: Pages coordinates multi-block actions inside one transaction

**Context.** Several actions change more than one block: joining (Guests and Access), withdrawing (Guests and Access), deleting a question (Event and Guests' answers), stopping taking part after joining (Event and Guests), starting the draw (Draw and Event), deleting the event (all four). An interrupted change must leave the old or new state, never a mix (NFR7), and simultaneous actions must act as if one after the other (NFR10). The dependency graph must stay free of cycles.

**Decision.** Pages runs each multi-block action inside a single storage transaction and calls each owning block in turn; each block still checks its own rules. All storing blocks share one data store that supports such transactions, each block owning its own records.

**Consequences.**
- Positive: no block calls back into a block that depends on it, so there are no cycles; every multi-block action is all-or-nothing.
- Negative: Pages knows the order of calls for these six actions; the data store must support transactions across the blocks' records.
- Neutral: the data store technology is chosen later with the owner's yes.

**Alternatives Rejected.**
- Event calls the other blocks to delete everything: creates cycles (Event would depend on Guests, Draw and Access, which depend on Event).
- Each block publishes events that others react to: avoids cycles, but adds machinery and makes all-or-nothing changes harder for a single small app.

## ADR-006: The organizer joins like a guest and is marked as the organizer

**Context.** The organizer may take part (FR2.4) by joining through the event page like any guest, and the organizer page must say whether they have joined (AC1.7.1, AC1.7.2). Switching to "not taking part" after joining removes their entry (refined mockups C-08).

**Decision.** The organizer page's "Join from the event page" link opens the join form in organizer mode, authorised by the organizer link; the Guest created that way has isOrganizer set. Only one Guest can be the organizer.

**Consequences.**
- Positive: the organizer page can say "You have joined" without guessing from names or emails; stopping taking part removes exactly the right entry.
- Negative: the join form has a second entry route to secure through Access.
- Neutral: the organizer still gets a personal link like everyone else, so their match stays secret from their own organizer page.

**Alternatives Rejected.**
- Match the organizer by email: the organizer never gives an email when creating the event, and a typo would break the link.
- No link between the organizer and their entry: the organizer page could not say whether they have joined (AC1.7.1, AC1.7.2).
