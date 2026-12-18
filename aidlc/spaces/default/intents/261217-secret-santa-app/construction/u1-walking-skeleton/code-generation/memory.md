<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

- 2026-12-18T03:50:00Z — The plan's "post with Origin: null on /p/" test uses the /o/ draw post: U1 has no /p/ post.

## Deviations
- 2026-12-18T03:50:00Z — The Draw block takes computeMatches as a dependency, because the plan orders the blocks (Steps 7-9) before the pure logic (Steps 10-11).
- 2026-12-18T03:50:00Z — The build stopped at Step 12 on a usage limit and resumed from Step 13 with the same builder; no work lost.
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
- 2026-12-18T03:50:00Z — Three bits of wording have no mockup source (fewer-than-2 draw refusal, the over-64 KB page, no pre-selected take-part choice); raised with the owner.
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
