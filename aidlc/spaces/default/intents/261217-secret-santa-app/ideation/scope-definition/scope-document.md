# Scope Document: Secret Santa Web App (first version)

Inputs: the approved intent statement (`ideation/intent-capture/intent-statement.md`), feasibility assessment (`ideation/feasibility/feasibility-assessment.md`), constraint register (`ideation/feasibility/constraint-register.md`) and the answers in `scope-definition-questions.md` (Q1-Q8). Capability numbers C1-C7 are the ones listed in the questions file, taken from the request.

## Minimum Viable Scope

One Secret Santa event, run from the owner's computer, where guests opt themselves in, answer the organizer's questions, and after the draw see who they buy for and that person's answers. It must work within 2 weeks (constraint OC2), at $0 (OC1).

## In Scope

| Capability | What it means for the first version | Source |
|------------|-------------------------------------|--------|
| C1. Create the event | The organizer sets up one event | Q1, Q2 |
| C3. Gift expectations | The organizer writes plain-text guidance (for example amount to spend, no gag gifts) | Q1 |
| C4. Questions for guests | The organizer writes questions and marks each as required or optional | Q1, Q5 |
| C5. Guest opt-in | Guests add their own name and email and answer the questions from the event page | Q1 |
| Own-entry changes | Each guest can edit or withdraw their own entry until the draw starts | Q8 |
| Organizer participation | The organizer chooses whether to take part in the draw; if so, they see only their own match | Q3, constraint RC3 |
| C6. Start the draw | Each participant gets exactly one other participant, never themselves; once started, the guest list and matches are locked | Q1, Q4, intent-statement success metrics |
| C7. See your match | Each participant sees only their own recipient and that person's answers | Q1, intent-statement success metrics |
| Outside access | Guests reach the app on the owner's computer from their own devices; the way in is chosen in Inception | constraint TC1-TC4, feasibility-assessment |

## Out of Scope (first version)

| Excluded | Why | Source |
|----------|-----|--------|
| C2. The organizer adding, editing or removing guests | Guests add themselves; fixes come from the guest | Q1, Q8 |
| Emails or other notifications | Guests visit the event page themselves | intent-statement scope signal |
| Rules about who cannot draw whom | Not needed for the first version | Q6 |
| More than one event at a time, and past events | Planned for later | Q2 |
| Any change after the draw starts (redo, add, remove) | Everything is locked once the draw starts | Q4 |
| The organizer seeing the full list of matches | Matches stay secret from everyone but the giver | constraint RC3 |

## Value Stream Map

```mermaid
flowchart LR
  A["Organizer sets up event: expectations and questions"] --> B["Guests opt in and answer questions"]
  B --> C["Guests fix or withdraw their own entry"]
  C --> D["Organizer starts the draw: list locked"]
  D --> E["Each guest sees their recipient and that person's answers"]
  E --> F["Guest chooses a fitting gift before the party"]
```

<!-- Text fallback: Organizer sets up the event with gift expectations and questions; guests opt in and answer; guests may fix or withdraw their own entry; the organizer starts the draw, which locks the list; each guest sees their recipient and that person's answers; the guest chooses a fitting gift before the party. -->

## Sequencing

Value first (Q7): build the guest journey end to end (set up, opt in, draw, see match) working on one computer, then add outside access so guests can reach it from their own devices.

## Hard Deadlines

| Deadline | Applies to | Source |
|----------|-----------|--------|
| Within 2 weeks of 2026-12-17 | Everything in scope | constraint OC2 |

## Scope vs. Timeline

Six of the seven requested capabilities plus outside access fit a 2-week window only if nothing else is added; removing C2 and the who-cannot-draw-whom rules (Q1, Q6) keeps the first version small. The main schedule risk is outside access to a home computer (feasibility-assessment risk table).

## Assumptions & Open Questions

- Open for Requirements Analysis: how a guest gets back to their own entry (to edit it before the draw, or see their match after) without accounts or emails.
- Open for Requirements Analysis: with C2 out, the organizer cannot remove a joke or duplicate entry; only its author can withdraw it.
