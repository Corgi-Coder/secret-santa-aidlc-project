# Intent Backlog: Secret Santa Web App

Prioritized with MoSCoW. Proto-units are early groupings for Inception to refine; they are not final units of work. Based on `scope-document.md`, the intent statement (`ideation/intent-capture/intent-statement.md`), the feasibility assessment (`ideation/feasibility/feasibility-assessment.md`) and the constraint register (`ideation/feasibility/constraint-register.md`).

## Proto-Units

| ID | Proto-unit | Covers | Priority | Depends on | Order (value first, Q7) |
|----|-----------|--------|----------|------------|-------------------------|
| PU1 | Event setup | C1 create event; C3 gift expectations; C4 questions with required/optional marks (Q5); organizer chooses whether to take part (Q3) | Must | none | 1 |
| PU2 | Guest opt-in | C5 guests add name, email and answers; each guest edits or withdraws their own entry until the draw (Q8) | Must | PU1 | 2 |
| PU3 | The draw | C6 start the draw: each participant gets exactly one other, never themselves; list and matches locked afterwards (Q4) | Must | PU2 | 3 |
| PU4 | Match reveal | C7 each participant sees only their own recipient and that person's answers; no one else, the organizer included, sees a match (constraint RC3) | Must | PU3 | 4 |
| PU5 | Outside access | Guests reach the app on the owner's computer from their own devices; reachable until the party (constraints TC1-TC4) | Must | PU1-PU4 working on one computer | 5 |

## Won't Have (this time)

| Item | Source |
|------|--------|
| C2. Organizer adds, edits or removes guests | Q1 |
| Emails or other notifications | intent-statement scope signal |
| Who-cannot-draw-whom rules | Q6 |
| Several events at once; past events | Q2 (later) |
| Changes after the draw | Q4 |

## Dependencies

```mermaid
flowchart LR
  PU1["PU1 Event setup"] --> PU2["PU2 Guest opt-in"]
  PU2 --> PU3["PU3 The draw"]
  PU3 --> PU4["PU4 Match reveal"]
  PU4 --> PU5["PU5 Outside access"]
```

<!-- Text fallback: PU1 Event setup comes first, then PU2 Guest opt-in, then PU3 The draw, then PU4 Match reveal; PU5 Outside access follows once PU1-PU4 work on one computer. -->

## Assumptions & Open Questions

- Open: PU2 and PU4 both depend on how a guest gets back to their own entry without accounts or emails; settle in Requirements Analysis.
