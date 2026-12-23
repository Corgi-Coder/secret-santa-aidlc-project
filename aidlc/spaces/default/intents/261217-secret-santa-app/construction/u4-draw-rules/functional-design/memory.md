<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-22T16:30:00Z — Much of U4 already exists from U1-U3 (runDraw in one transaction, already-drawn refusal, the lock, the locked bar text). U4 raises the minimum from U1's interim 2 to 3, adds the confirmation, the bar states and layout, and the tests for simultaneous draws and joins.
- 2026-12-22T16:30:00Z — Owner chose Q1 A: the draw is allowed with a count warning in the confirmation when anyone still needs a required answer.
- 2026-12-22T16:30:00Z — Without scripts the draw goes through a confirmation page, matching delete-event on S2, so the draw is never one click.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
