<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-22T10:50:00Z — no questions asked: the stack (U1 TS1-TS8) and every inception NFR target are settled, and U2's design answered its own open points (Q1-Q4)

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-22T11:05:00Z — review iteration 1: the first draft's Origin check under /o/ would have refused the app's own saves (no-referrer makes browsers send Origin: null); NFR2.3 now follows U1's rule and checks Sec-Fetch-Site only
- 2026-12-22T11:05:00Z — the leftover-backups page moved from /deleted to /deleted/{token} so file names are not open to anyone reaching the app; functional design updated to match

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-22T10:50:00Z — compact the store (VACUUM) after the event is deleted so removed personal data does not linger in free pages (NFR8.1); costs a moment on delete, within NFR6.2's 5 seconds
- 2026-12-22T10:50:00Z — name ordering done in code with a locale-neutral collator rather than in SQL, since SQLite's comparison does not ignore accents

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
