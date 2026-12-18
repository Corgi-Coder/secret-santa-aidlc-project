<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-18T00:50:00Z — Node.js built-ins only (owner Q1-Q3): one install and no packages, at the cost of hand-built HTML (escaping centralised and tested, NFR3.1) and reliance on the newer node:sqlite module.
- 2026-12-18T00:50:00Z — No browser automation (Q4): request-level tests plus by-hand phone, keyboard and zoom checks in the done-check.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-18T00:50:00Z — Exact test-runner coverage flags are confirmed against the installed Node.js version in Code Generation; Node.js itself is installed only with the owner's yes then.
- 2026-12-18T00:50:00Z — Owner did not object to the new S1 message "Error: Choose whether you take part." when asked before this stage's questions.
