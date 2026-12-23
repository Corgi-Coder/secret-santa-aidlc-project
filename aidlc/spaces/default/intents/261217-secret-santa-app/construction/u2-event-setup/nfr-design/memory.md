<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-22T11:20:00Z — no questions asked: U1's design already fixed the shell, store, log and backup patterns, and U2's NFR requirements left no open choice

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-22T11:20:00Z — reliability-design replaces U1 reliability-design's "deletes every file in SANTA_BACKUP_DIR" with the backup command's name pattern; U1's approved file is left unchanged and Code Generation follows U2's line

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-22T11:20:00Z — compaction retry at start-up whenever no event exists, instead of a stored flag; costs a near-empty VACUUM per start, avoids a schema change to C3

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
