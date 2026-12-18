<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-17T23:52:00Z — the organizer's link to their own guest entry was not specified upstream; chose an organizer-mode join route that marks the Guest (ADR-006) so AC1.7.1/AC1.7.2 can be answered without matching on names or emails.
- 2026-12-17T23:52:00Z — the event link carries no secret (NFR2 only requires secrets for organizer and personal links); with one event, the event link identifies it by id.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-17T23:53:00Z — multi-block actions are coordinated by Pages inside one transaction (ADR-005) rather than by events or by Event calling others; keeps the graph acyclic at the cost of Pages knowing call order for six actions.
- 2026-12-17T23:53:00Z — secrets stored readable, not hashed (ADR-002), because FR7.1 and FR2.5 must show links again; relies on data staying on the owner's computer.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-17T23:54:00Z — Infrastructure Design must prove the guest route never passes the hosting-computer check (ADR-004); otherwise the local-only page is switched off.
