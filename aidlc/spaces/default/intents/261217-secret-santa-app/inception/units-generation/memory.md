<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-18T00:02:00Z — US2.2 (join with answers) placed in U1 with questions seeded in tests, since the skeleton needs a working join before U2 builds the question editor.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-18T00:04:00Z — US4.4 row names U2, U3 and U4, each tracing only the AC4.4.1 refusals for the actions it builds (Q5 = B), rather than every listed Unit tracing every criterion; the split is written in the story map. traceability.json targets U4.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-18T00:00:00Z — Q4 (later Units need only U1) conflicted with US4.4 needing the setup and entry actions; asked follow-up Q5, owner chose per-Unit lock tests to keep U2-U5 independent.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-18T00:05:00Z — U2-U5 all extend the organizer page; if built at the same time, merges into shared page files need care.
