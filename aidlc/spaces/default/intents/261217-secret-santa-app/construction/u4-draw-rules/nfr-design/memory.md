<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-22T16:40:00Z — Start the draw becomes a link to the no-script confirmation page, which the script turns into the dialog, copying how Delete event already works on S2.
- 2026-12-22T16:50:00Z — Review 1 found U1's POST /o/:secret/draw was never marked organizer: true, so it had no cross-site check. U4 fixes it in this unit; the security design records the fix.
- 2026-12-22T16:50:00Z — Missing-answers count is worked out in JavaScript with the existing trim rule, not SQL TRIM, so "missing" means the same thing everywhere.
- 2026-12-22T16:40:00Z — Simultaneous-action tests check both orders deterministically, since one Node process serialises synchronous transactions; HTTP Promise.all runs are kept only as a smoke check.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
