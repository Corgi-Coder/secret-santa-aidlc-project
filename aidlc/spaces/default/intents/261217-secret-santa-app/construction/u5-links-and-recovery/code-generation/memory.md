<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-23T00:00:00Z — orderForPicker takes join time only when a row has one; guests.listGuests() (left unchanged, as logical-components.md says) returns rows in join order without joinedAt, and the stable sort keeps that order for equal name and email.
- 2026-12-23T00:00:00Z — organizer handlers now also receive `query` (URLSearchParams of the request's query string), since the server stripped the query before routing and the no-script page needs `guest`.
- 2026-12-23T00:00:00Z — the host page's heading is the event name alone (BR2.2 "headed with the event name"); its <title> is "<event> — Organizer".
- 2026-12-23T00:00:00Z — the dialog and the no-script page label the link field "Personal link" (performance-design.md names the copyLink block with that label; the mockup shows no label).
- 2026-12-23T00:00:00Z — Step 4 Green added only a listener-only isHostRequest so the Access test passed; the full check waited for its own Red at Step 6.

## Deviations

- 2026-12-23: In the real-browser check, the conductor found the list showed no numbers, because card rows hide the ol's markers. Each row now carries a .question-number column like the question rows, written test-first. Two layout tests changed with it.
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-23T00:00:00Z — changed a second earlier test, test/u2/who-joined.test.js: it asserted no email anywhere on S2, which AC6.1.2 ("name (email)" in the picker) contradicts; narrowed to "no email outside the picker" and added a check that the picker shows each guest as name (email).
- 2026-12-23T00:00:00Z — an empty guest id in the JSON lookup path answers S7a (404 HTML), not 404 JSON: matchRoute never matches an empty segment, so the route is not reached.
- 2026-12-23T00:00:00Z — the no-pairing check on the no-script link page first removes that page's own warning paragraph ("… who <name> is buying for."), which BR1.3 requires and which names one guest only.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-23T00:00:00Z — the guest id in the JSON lookup path is left visible in the error log (only the secret segment is ***, as src/log.js does); a guest id opens nothing without the organizer secret, and changing the shared redaction was out of scope.
- 2026-12-23T00:00:00Z — main() logs and carries on if reading the organizer secret for the start-up lines fails, rather than stopping the app: the host page remains a way back (NFR7.1).

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-23T00:00:00Z — owner to confirm the second changed earlier test (test/u2/who-joined.test.js) and the extra "Personal link" field label before approval.
