<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-23T18:10:00Z — 152 NFR targets from U1-U5 plus 5 project targets (coverage floor, TDD, suite green, Standard volume, CI). CI is N/A: the plan skipped ci-pipeline.
- 2026-12-23T18:10:00Z — 14 targets need a real browser or device (keyboard, zoom, 320 px, phone through Funnel); all automated halves pass in Node, so they are Unverified only for lack of a real browser or device and are handed to the owner's by-hand checks before the merge. U1's phone and incognito check through Funnel was done at the skeleton checkpoint, so U1 NFR5.1, NFR7.5 and NFR11.3 are Met.

## Deviations

- 2026-12-23: Re-run after U5 revision 2. The full suite now has 517 tests and all pass (98.05% lines). U5 matrix rows were regenerated from the revised U5 NFR requirements, NFR4.2 was added, and AC6.1.1 now points at lost-link.test.js. Still 14 targets Unverified, all by-hand.
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
