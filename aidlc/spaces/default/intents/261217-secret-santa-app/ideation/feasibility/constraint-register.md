# Constraint Register: Secret Santa Web App

Grounded in the approved intent statement (`ideation/intent-capture/intent-statement.md`) and `feasibility-questions.md`.

## Technical Constraints

| ID | Constraint | Source |
|----|------------|--------|
| TC1 | The app runs on the owner's own computer. | Q1 |
| TC2 | Guests use the app from their own devices, without being at the owner's computer or home. | Q1 |
| TC3 | The app is reachable from when guests start opting in until the party. | Q8 |
| TC4 | The way guests reach the owner's computer is chosen in Inception, after comparing options. | Q9 |
| TC5 | No other systems to integrate with; code is kept on GitHub. | Q7 |
| TC6 | Any tool or library may be installed only after the owner says yes. | Q5 |
| TC7 | The technology stack is chosen during Inception. | intent-statement.md |

## Organizational Constraints

| ID | Constraint | Source |
|----|------------|--------|
| OC1 | Budget is $0: free tiers only. | Q2 |
| OC2 | The first version must work within 2 weeks of 2026-12-17. | Q4 |
| OC3 | The owner alone decides scope and priority. | intent-statement.md (stakeholders) |
| OC4 | Online accounts beyond GitHub are not yet decided. | Q3 |

## Regulatory and Data Constraints

| ID | Constraint | Source |
|----|------------|--------|
| RC1 | No formal regulation applies. | Q6 |
| RC2 | Personal data (names, emails, answers) stays private to the event, and no more is collected than needed. | Q6 |
| RC3 | Each giver sees only their own recipient; the organizer cannot see the full list. | intent-statement.md |
| RC4 | No emails or other notifications are sent. | intent-statement.md (scope signal) |

## Assumptions & Open Questions

- Open: whether OC4 (accounts) limits TC4 (outside access); to settle in Inception.
