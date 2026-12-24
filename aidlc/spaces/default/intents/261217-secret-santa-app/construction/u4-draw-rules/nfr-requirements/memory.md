<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-22T16:35:00Z — No questions for the owner: every target comes from the inception NFRs and U4's design. The draw address reuses U2's organizerRoute guard (Sec-Fetch-Site only), so no new security mechanism.
- 2026-12-22T16:35:00Z — NFR10 for U4 adds a withdraw-versus-draw case (NFR10.3) beside the two the story names, since a withdrawal can drop the count below 3 mid-draw.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
