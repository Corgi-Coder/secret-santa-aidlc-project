<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-22T10:30:00Z — the question-limit refusal reuses the contract's not-allowed reason "full" with its own message, since the contract lists no separate reason for 20 questions reached

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-22T10:30:00Z — rules cite U1's join and lock rules by description, not by ID, so the traceability check does not read them as U2 orphans
- 2026-12-22T10:45:00Z — review R-02: guests.unansweredRequired moves from U3 to U2 (C2 note), because AC1.5.4 is U2's; U3 reuses it for the save refusal
- 2026-12-22T10:45:00Z — review R-01: delete removes only backup copies matching the backup command's santa-YYYYMMDD-HHMMSS pattern, narrower than U1 reliability-design's "every file in SANTA_BACKUP_DIR", so the owner's other files there are safe
- 2026-12-22T10:45:00Z — review R-07: the locked take-part text follows the joined state ("You joined and are in the draw." / "You're not in the draw.") instead of the mockup's "You're taking part: Yes/No"

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-22T10:30:00Z — organizer page needs scripts (Q4 A); delete event keeps a no-script form so erasure always works

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-22T10:30:00Z — five pieces of new wording with no mockup source are listed at the end of rules.md for the owner to see at code generation
