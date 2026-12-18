# RAID Log: Secret Santa Web App

Grounded in the approved intent statement (`ideation/intent-capture/intent-statement.md`), `feasibility-assessment.md`, `constraint-register.md` and `feasibility-questions.md`.

## Risks

| ID | Risk | Likelihood | Impact | Mitigation | Owner |
|----|------|------------|--------|------------|-------|
| R1 | The owner's computer sleeps, restarts for updates, loses power or loses its connection while guests need it (Q8). | Medium | High | Turn off sleep and automatic restarts for the event window; give guests a simple way to check back later; note this in the run instructions. | Owner |
| R2 | Opening the home computer to the internet lets strangers reach it (Q1, Q9). | Medium | High | Inception compares the ways in and picks one with the smallest exposure; expose only the app, nothing else on the machine. | Owner, with Inception |
| R3 | The 2-week deadline is tight for a 19-stage workflow (Q4). | Medium | High | Keep the first version to what the intent statement asks; leave extras out; keep moving through gates promptly. | Owner |
| R4 | Without accounts, a guest's private page could be opened by someone else who gets hold of its link (intent-statement.md secrecy metric). | Medium | Medium | Inception decides how a guest proves a page is theirs, using no emails or notifications. | Inception |
| R5 | The owner can technically read the stored matches (Q1, intent-statement.md). | High | Low | Owner accepts this; the app hides matches on every screen, the organizer's included. | Owner |
| R6 | The chosen outside-access option needs an account or a paid tier (Q2, Q3). | Low | Medium | Compare only options with a free tier; ask the owner before opening any account. | Inception |

## Assumptions

| ID | Assumption | To confirm by |
|----|------------|---------------|
| A1 | Guest numbers are small (one party), within what a home computer and connection can serve. | Requirements Analysis |
| A2 | The owner accepts being technically able to read stored matches (R5). | Requirements Analysis |

## Issues

None at present.

## Dependencies

| ID | Dependency | Why |
|----|------------|-----|
| D1 | The owner's computer, kept on and online for about 2 weeks | It hosts the app (Q1, Q8) |
| D2 | The owner's home internet connection | Guests reach the app through it (Q1) |
| D3 | GitHub | Holds the code (Q7) |
| D4 | Tools approved by the owner for building and running the app | Installs need the owner's yes (Q5) |
