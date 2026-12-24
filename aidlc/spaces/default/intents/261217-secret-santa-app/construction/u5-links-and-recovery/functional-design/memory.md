<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-23T13:30:00Z — The host page is a short page with only the organizer link (Q1 = A). This keeps every change on the main listener, where the cross-site and Host checks already work; the host-only listener needs no form posts.
- 2026-12-23T13:30:00Z — "No sign of forwarding" (ADR-004) is made concrete as a list of forwarding headers, including any "Tailscale-" header. It is checked on top of the port rule U1's infrastructure design set.
- 2026-12-23T13:30:00Z — The no-script picker is a GET form to a new /o/{secret}/link page, following the no-script pattern U2 and U4 used for delete and draw.
- 2026-12-23T13:40:00Z — Review iteration 1 READY with six Minor findings, all fixed: C2 functions listed as U5 additions (R-01); RequestFacts amendment to C2 noted (R-02); Referrer-Policy extended to /organizer (R-03); short host page recorded as a departure from the mockup (R-04); dialog accessibility detailed in BR1.3 (R-05); the Host check uses the actually bound host port (R-06).
- 2026-12-23T23:10:00Z — Reopened after the owner's by-hand check (Q4-Q7). The live update reads S2 itself and swaps three server-rendered parts, so no markup is built from values in the script (NFR3) and the draw bar stays consistent with the list without a second rendering path.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-23T13:30:00Z — The hosting-computer page departs from the mockup's notice on the full S2 page (owner's Q1 = A); recorded in functional-spec.md "Departures from the mockups".
- 2026-12-23T23:10:00Z — The picker, dialog, JSON lookup and no-script link page are removed (Q5 = A), which amends C1. Recorded under "Changes to C1" and "Departures from the mockups".

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-23T13:30:00Z — The start-up message prints the organizer secret to the terminal, while NFR11.2 kept the start line secret-free. The terminal is the owner's own window and ADR-004 asks for it; the error log still never holds a secret.
- 2026-12-23T23:10:00Z — S2 now holds every guest's personal link, so anyone seeing the organizer's screen can see them. The owner chose this over click-to-show (Q5 = A); the warning above the list and the organizer secret, no-store and no-referrer protect it.
- 2026-12-23T23:10:00Z — Polling every 10 s (Q4 = A) over server push: no library, and 20 guests make S2 cheap to render; it pauses while the tab is hidden.
- 2026-12-23T23:20:00Z — Review iteration 1 NOT-READY: R-01 (Major) handlers lost after a swap, fixed with one delegated Copy listener and a draw bar that is updated, not replaced; R-02 focus freeze, fixed by moving focus to the same guest's control; R-03 S2 GET has no cross-site check and crossSiteGet goes with the removed routes; R-04 data-live-part hooks and comparison against the last server HTML.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
