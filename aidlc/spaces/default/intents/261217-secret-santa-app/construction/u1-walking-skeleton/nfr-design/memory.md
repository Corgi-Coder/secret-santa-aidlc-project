<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-18T00:58:00Z — Backup via SQLite's online backup in a separate command (Q1) rather than file copy, because WAL mode can hold committed changes outside the main file (NFR review finding).
- 2026-12-18T00:58:00Z — Origin check on POSTs instead of CSRF tokens: no cookies exist, so a same-origin check is enough and keeps forms plain.
- 2026-12-18T01:05:00Z — Revised after review R-01: no-referrer makes browsers send Origin: null on secret pages, so posts under /o/ and /p/ now rely on the secret in the address; only POST /events and the join post keep a Sec-Fetch-Site/Origin check.
- 2026-12-18T00:58:00Z — No restart loop (Q3): simpler, and the owner is present during the event.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-18T00:58:00Z — The node:sqlite online backup API must be confirmed on the installed Node.js version in Code Generation; NFR7.5 and NFR13.1 deferred to Infrastructure Design.
