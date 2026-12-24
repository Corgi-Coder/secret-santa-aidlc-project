<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-23T13:45:00Z — No questions: every target follows from the inception NFRs, ADR-004 and the U5 design. NFR11.2 is narrowed for U5: the organizer link may go to standard output at start-up (ADR-004) but never to the error log.
- 2026-12-23T13:45:00Z — Concurrency is read-only for U5; the only race worth testing is a lookup against that guest's withdrawal (NFR10.1), since the server is single-threaded and each request runs to completion.
- 2026-12-23T13:50:00Z — Review iteration 1 READY (1 Major, 4 Minor), all fixed: NFR2.2 now names the new per-route flag, because organizerRoute skips the cross-site check for GETs (R-01, confirmed in src/server.js); NFR7.2 counts store writes, since WAL hides file changes (R-02); Via added to the forwarding headers, static files on the host port explained, BR4.1 cases split into request tests, start-up test and by-hand check (R-03); the no-await rule makes the race outcome hold by construction (R-04); start-up output must not be redirected (R-05).

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-23T23:30:00Z — Reopened after the owner's by-hand check. NFR1.2 now allows every live personal link on S2 (owner Q5 = A), protected by the organizer secret, no-store and no-referrer; the lookup's cross-site flag (old NFR2.2) goes with the lookup. New NFR4.2 keeps the theme CSS-only with the CSP unchanged.
- 2026-12-23T23:40:00Z — Review iteration 1 READY with four Minor findings, all fixed: named contrast pairs and no meaning by color alone (R-01); a counted-read test for the list (R-02); same-origin no-store update fetch and a stronger no-match check (R-03); a concrete no-animation test (R-04).

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
