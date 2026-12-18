# Feasibility Assessment: Secret Santa Web App

Inputs: the approved intent statement (`ideation/intent-capture/intent-statement.md`) and the answers in `feasibility-questions.md` (Q1-Q9). No market research was run for this scope.

## Verdict

**Feasible, with conditions.** The product itself is small: one event, a guest list, gift guidelines, a few questions, a draw, and a private page per guest (intent-statement.md). Nothing in it needs unusual technology. The conditions come from where it runs: on the owner's own computer, reachable from the internet, for about two weeks, at no cost (Q1, Q2, Q4, Q8).

## Technical Viability

| Area | Assessment | Basis |
|------|------------|-------|
| Shared event data | Viable. Guests on different devices must see the same event, so the app needs one shared copy of the data; the owner's computer will hold it. | intent-statement.md; Q1 |
| The draw | Viable. Giving each person exactly one other person, never themselves, is a well-understood problem with at least 2 participants. | intent-statement.md success metrics |
| Keeping matches secret | Viable in the app: each guest sees only their own match. One caveat: because the data sits on the owner's computer, the owner could read the stored data outside the app. The app can hide matches from the organizer's screens, but not from the person who owns the machine. | intent-statement.md (secrecy metric); Q1 |
| Reaching a home computer from outside | Viable but needs a deliberate choice. A home computer is not reachable from the internet by default; Inception will compare the ways in and propose one. | Q1, Q9 |
| Running continuously for ~2 weeks | Viable with discipline: the computer must not sleep, restart for updates, or lose power or connection while guests use it. | Q8 |
| Cost | Viable at $0: the app runs on hardware the owner already has; any outside access service must have a free tier. | Q2 |
| Build tools | Viable: tools can be installed, each with the owner's yes first. | Q5 |
| Integrations | None needed. | Q7 |

## Risk Analysis (summary)

The full list, with owners and mitigations, is in `raid-log.md`.

| Risk | Likelihood | Impact | Why it matters |
|------|------------|--------|----------------|
| Owner's computer is off, asleep or offline when a guest visits | Medium | High | Guests cannot opt in or see their match (Q8) |
| Opening a home computer to the internet exposes it to strangers | Medium | High | The way in must be chosen with security in mind (Q9) |
| Two-week deadline against a 19-stage workflow | Medium | High | The first version must work within 2 weeks (Q4) |
| Guests need a way to come back to "their" page without accounts | Medium | Medium | Matches must stay secret (intent-statement.md) |
| The owner can technically read the stored matches | High | Low | The organizer is meant not to see the full list (intent-statement.md) |

## Recommendations for Inception

- Choose the way guests reach the owner's computer with security trade-offs written down (Q9).
- Keep the app small enough to build and test within 2 weeks; leave out anything not in the intent (Q4).
- Decide how a guest returns to their own page and proves it is theirs, without accounts or emails (intent-statement.md; emails are out of scope).
- Store only what the intent needs: names, emails, answers, matches (Q6).
- Plan for the computer staying on: no sleep, no automatic restarts during the event window (Q8).
- Ask the owner before installing any tool (Q5).

## Assumptions & Open Questions

- [assumption] Guest numbers are small (one party), so the owner's computer and home connection can handle the load.
- [assumption] The owner accepts that, as the machine's owner, they could technically read the stored matches, and the app only hides them on screen.
- Open: which accounts, if any, the outside-access option needs (Q3 is not yet defined).
