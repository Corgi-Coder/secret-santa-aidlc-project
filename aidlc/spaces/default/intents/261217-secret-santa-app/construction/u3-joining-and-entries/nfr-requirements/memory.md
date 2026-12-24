<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-22T13:55:00Z — No questions asked: every target follows from the inception NFRs, U3's design and the baseline U1/U2 built. The cross-site check U2 uses under /o/ is extended to U3's /p/ changes (NFR2.3), answering the design review's open point.
- 2026-12-22T13:55:00Z — Withdrawal is not a full-event delete, so no compaction: secure_delete (already on) overwrites the removed rows; the removed marker holds only the secret and guest id (NFR8.1).

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
