<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

- 2026-12-17T23:30:00Z — Q4 autosave conflicted with stories that expect a "Saved" message and with guest-entry validation; asked follow-up Q5, owner chose per-field autosave everywhere with unsaved invalid values.
- 2026-12-17T23:35:00Z — added S8 "Event already set up" (US1.3) and a "removed" variant of S7 (AC3.2.3), which the rough wireframes lacked.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-17T23:36:00Z — rough Flow 3 "Save changes" button replaced by autosave on leaving a field (Q4, Q5).
- 2026-12-17T23:45:00Z — owner chose "Fix all" for review R-01..R-06; added C-08 take-part choice, delete-question confirm, exact error texts, connection/stale rules, non-fixed draw bar on short windows.
- 2026-12-17T23:47:00Z — re-review READY; one Minor left: S2 lacks limit hints for expectations and question wording though F2 claims them. Raised with the owner at the gate.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-17T23:37:00Z — palette hex values are a starting point; contrast must be measured before release (design-system-mapping.md).
