# User Stories Assessment

Input: `inception/requirements-analysis/requirements.md` (FR1-FR8, NFR1-NFR13) and `inception/practices-discovery/team-practices.md`.

## Decision

Execute.

## Rationale

The app is entirely user-facing, with two personas whose views differ sharply: the organizer must never see matches, and each guest sees only their own. Its business rules (the draw, the lock after the draw, link secrecy) are easy to get subtly wrong. Stories with Given/When/Then criteria give the test-first practice in `team-practices.md` a ready list of failing tests to write.

## Factors Considered

| Factor | Finding |
|--------|---------|
| Project type | Greenfield web app |
| User-facing scope | Every requirement in FR1-FR8 is something a person sees or does |
| Personas | Omar the Organizer and Sally Santa, with different permissions |
| Complexity signals | Fair draw with no self-match; secrecy; lock after the draw; simultaneous actions |
| Team practice | Test first, one test per requirement: acceptance criteria map directly to tests |

## Where Stories Add the Most Value

- The draw and its lock (US4.x): exact pass/fail rules for fairness and "nothing changes after".
- Secrecy (US5.1, US1.6, US6.1): what each persona can and cannot see.
- Joining and fixing an entry (US2.x, US3.x): validation, duplicates and limits.

## Story Plan

- 2 personas (Q3), 24 stories in 6 journey groups (Q1, Q2), each a day or less of work.
- 20 Must Have, 3 Should Have, matching Q4; the first-version line is set in Delivery Planning.
