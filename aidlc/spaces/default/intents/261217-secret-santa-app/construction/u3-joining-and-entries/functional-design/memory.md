<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-22T13:45:00Z — U1 already refuses a duplicate email at join and U2 already built "Needs an answer"; U3 keeps both and adds their tests rather than rebuilding them.
- 2026-12-22T13:45:00Z — U2's answer "guest pages keep working without scripts" means S5 needs a no-script save (owner chose per-field save, Q2) and a withdraw confirmation page, mirroring the delete-event page on S2.
- 2026-12-22T13:45:00Z — Every removed marker shows S7b, including the organizer's old link after choosing "No" on S2; U2's take-part test that expected S7a changes with this requirement.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-22T13:45:00Z — Two C1 addresses added (POST /p/{secret} for the no-script save, GET /p/{secret}/withdraw for the no-script confirmation), listed in functional-spec.md.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-22T13:45:00Z — Join checks run drawn, full, fields, duplicate email: a full or closed event is reported before field errors, so nobody fixes fields only to be told it is full.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
