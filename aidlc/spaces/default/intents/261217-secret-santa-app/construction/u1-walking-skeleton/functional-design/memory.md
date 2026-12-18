<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-18T00:40:00Z — AC4.3.4 ("every valid set appears") rules out single-cycle shuffles (Sattolo); chose shuffle-and-reject, uniform over all derangements, so mutual pairs can occur.
- 2026-12-18T00:40:00Z — S1 empty-name wording follows the refined mockups ("Error: Enter an event name.") over AC1.1.2's older text (owner, Q3).
- 2026-12-18T00:40:00Z — Organizer page after the draw shows "The draw has started." and no matches in U1 (BR5.8) so AC4.4.2 holds in the skeleton; U4 adds the full locked wording.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-18T00:40:00Z — Duplicate-email refusal (BR3.5) is built in U1, not only U3, because AC2.2.5 (double press adds once) needs it; U3 keeps the US2.3 tests and the S5 case.
- 2026-12-18T00:40:00Z — U1's draw refuses below 2 people (impossible otherwise); the at-least-3 rule stays in U4 as planned.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-18T00:40:00Z — Links built from one configured public base address (Q2) rather than the request's host: needs a setting at start-up, but links never show a local address and the host check stays independent (contract review R-02).
- 2026-12-18T00:40:00Z — Read-only entry page before the draw in U1 (Q4) gives S4's "Go to my entry" a target at the cost of a page U3 later replaces.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-18T00:40:00Z — How the public base address is supplied once Infrastructure Design picks the guest route; the data store and its one-after-another transactions are chosen in NFR Requirements.
