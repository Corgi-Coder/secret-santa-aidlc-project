# User Flows: Secret Santa Web App

Inputs: the intent statement (`ideation/intent-capture/intent-statement.md`), scope document (`ideation/scope-definition/scope-document.md`), intent backlog (`ideation/scope-definition/intent-backlog.md`), `wireframes.md` (screens S1-S7) and the answers in `rough-mockups-questions.md`.

## Overview

```mermaid
flowchart TD
  O1["Organizer creates event (S1)"] --> O2["Organizer page (S2): add questions, copy links"]
  O2 --> O3["Organizer shares event link"]
  O3 --> G1["Guest opens event page (S3)"]
  G1 --> G2["Guest joins with name, email, answers"]
  G2 --> G3["You're in: personal link shown (S4)"]
  G3 --> G4["My entry (S5): edit or withdraw until the draw"]
  O2 --> O4["Organizer starts the draw (S2b): everything locks"]
  G4 --> O4
  O4 --> G5["Guest opens personal link: My match (S6)"]
  G5 --> G6["Guest picks a gift before the party"]
```

<!-- Text fallback: The organizer creates the event (S1), adds questions and copies the links on the organizer page (S2), and shares the event link. A guest opens the event page (S3), joins with name, email and answers, and gets a personal link (S4). Until the draw, the guest can edit or withdraw (S5). The organizer starts the draw (S2b), which locks everything. The guest opens their personal link to see their match (S6) and picks a gift before the party. -->

## Flow 1: Set up the event

Persona: Omar the Organizer
Trigger: Omar wants to run a Secret Santa.
Steps:
  1. S1 -> enters event name and gift expectations, ticks whether he takes part -> event created, goes to S2.
  2. S2 -> copies the organizer link and keeps it private -> "Copied" shown.
  3. S2 -> adds questions, marking each required or optional -> questions listed.
  4. S2 -> copies the event link and shares it with guests -> "Copied" shown.
  5. If taking part -> opens the event link and joins like a guest (Flow 2).
Success outcome: guests have the event link; Omar has his organizer link.
Error paths:
  - Event name empty -> message under the field -> Omar types a name.
  - Omar loses the organizer link -> open question in `wireframes.md`.

## Flow 2: Join the Secret Santa

Persona: Sally Santa
Trigger: Sally receives the event link.
Steps:
  1. S3 -> reads expectations and how many have joined -> sees the join form.
  2. S3 -> types name, email and answers -> presses Join.
  3. S4 -> sees her personal link -> copies or bookmarks it.
Success outcome: Sally is in the draw and has her personal link.
Error paths:
  - Required answer missing -> message under the field and a summary at the top -> Sally fills it in; nothing typed is lost.
  - Draw already started -> S3b says joining is closed.

## Flow 3: Change or withdraw before the draw

Persona: Sally Santa
Trigger: Sally wants to fix an answer, or can no longer take part.
Steps:
  1. Opens her personal link -> S5 shows her entry.
  2. Edits and presses Save changes -> "Saved" shown.
  3. Or presses Withdraw -> confirms -> entry removed; link to the event page to join again.
Success outcome: her entry is right, or she is out of the draw.
Error paths:
  - The draw has started -> the personal link opens S6 instead; nothing can change (scope Q4).

## Flow 4: Start the draw

Persona: Omar the Organizer
Trigger: everyone who wants to take part has joined.
Steps:
  1. S2 -> checks the names and total -> presses Start the draw.
  2. S2b -> reads that this cannot be undone -> confirms.
  3. S2d -> sees that the draw has started and everything is locked; no matches shown.
Success outcome: every participant has exactly one other person to buy for, never themselves.
Error paths:
  - Too few people -> Start the draw disabled with the reason in text.
  - Omar cancels -> back to S2a, nothing changed.

## Flow 5: See my match

Persona: Sally Santa
Trigger: the draw has started.
Steps:
  1. Opens her personal link -> S6 shows "You are buying for: Dev", the gift expectations and Dev's answers.
Success outcome: Sally knows whom she buys for and what Dev likes.
Error paths:
  - Link broken or mistyped -> S7 -> ask the organizer to re-share it (Flow 6).

## Flow 6: Re-share a lost personal link (Q8, Q9)

Persona: Omar the Organizer
Trigger: a guest tells Omar they lost their personal link.
Steps:
  1. S2 -> chooses the guest's name under "Lost a link?" -> presses Show their link.
  2. S2c -> sees the link and the warning not to open it -> copies it and sends it to that guest.
Success outcome: the guest has their link again; Omar did not see the full list of matches.
Error paths:
  - Omar opens the link himself -> he sees that one guest's match (accepted in Q9).

## Assumptions & Open Questions

- None beyond those listed in `wireframes.md`.
