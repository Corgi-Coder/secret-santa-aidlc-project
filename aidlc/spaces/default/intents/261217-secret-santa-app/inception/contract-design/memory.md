<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-18T00:12:00Z — with one app and no network between Units, the inter-unit contracts are the in-program block functions (C2) and the shared data store (C3); the only external boundary is the browser-facing web addresses (C1).
- 2026-12-18T00:14:00Z — AC3.2.3 ("This entry was removed") needs a withdrawn link to be recognised, so Access keeps a "removed" marker instead of deleting the secret; deleting the event clears the markers too.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-18T00:15:00Z — removeGuest is built once in U1 and reused by U2 (stop taking part) and U3 (withdraw), which also settles units-generation review R-03.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-18T00:16:00Z — data store choice must give one-after-another transactions (NFR10); request facts available through the guest route decide whether isHostRequest is safe (ADR-004).
