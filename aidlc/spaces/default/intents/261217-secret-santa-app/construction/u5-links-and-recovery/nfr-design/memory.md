<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-23T13:55:00Z — The cross-site check for the two lookup GETs is an opt-in route flag (crossSiteGet), so S2 and other organizer GETs still open from links in chat or mail.
- 2026-12-23T13:55:00Z — The host check is a pure function taking header names and the bound port, so every case is a unit test; respondHost replaces the U1 stub and reuses notFound() for byte-identical S7a.
- 2026-12-23T13:55:00Z — getGuest and listGuests already exist in the Guests block; no change there.
- 2026-12-23T14:00:00Z — Review iteration 1 READY, six Minor findings fixed: S2 gains one listGuests query (R-01); link_secret bound restated (R-02); createApp returns organizerSecret for main() (R-03); one final RequestFacts shape recorded in the design, functional spec and entities (R-04); fault tests inject at the store per address (R-05); the dialog clears the link on close (R-06).

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-23T23:50:00Z — Reopened after the owner's by-hand check. The draw bar is swapped whole and re-wired (its control changes kind), not text-patched; a drawn answer reloads the page. Copy moves to one delegated listener so swapped rows work. The live update reads S2 itself through an inert DOMParser document: no markup from values, one escaped rendering path.
- 2026-12-23T23:58:00Z — Review iteration 1 NOT-READY: R-01 (Major) border-image loses rounded corners and side borders, so the stripe is a background band; R-02 (Major) a delegated Copy listener on main would break existing start() tests, so per-button wiring stays and swapped parts are wired; R-03 8 s abort on each check; R-04 baseline is the browser serialization taken before other wiring, and per-row Copy test ids. Contrast pairs all pass (lowest 6.38:1).

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
