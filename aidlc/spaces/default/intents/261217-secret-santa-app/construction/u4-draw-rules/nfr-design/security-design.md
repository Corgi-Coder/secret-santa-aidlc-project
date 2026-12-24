# Security Design: U4 Draw rules

Inputs: `construction/u4-draw-rules/nfr-requirements/security-requirements.md` (NFR1.1, NFR1.2, NFR2.1-NFR2.3, NFR3.1, NFR11.1), `functional-design/functional-spec.md` (W2, W3, C1 additions), `inception/contract-design/contract-summary.md`, and the code as built (`src/server.js` `organizerRoute` and `isCrossSiteFetch`, `src/pages/render.js` escaping `html` tag, `src/log.js`).

U4 adds no new security mechanism. Both draw addresses go through what U1-U3 built.

## Pattern 1: Both draw addresses behind `organizerRoute` (NFR2.1, NFR2.2, NFR2.3)

- `GET /o/:secret/draw` (new) gets `organizer: true, body: 'none'`. `POST /o/:secret/draw` exists from U1 **without** `organizer: true`, so today it skips the cross-site check; U4 adds `organizer: true, body: 'form'` to it, removes its own now-redundant secret lookup, and adds a test that a cross-site draw post writes no match (a fix to U1's route, recorded in the code summary). With both entries marked, `organizerRoute` runs, in order: resolve the organizer secret (anything else → the shared S7a 404, nothing changed); for the POST only, `isCrossSiteFetch` (Sec-Fetch-Site present and not `same-origin`/`none` → 404, no match written; `Origin` is never read); the 64 KB body limit; then the handler.
- The draw POST is `body: 'form'`: any form body is read under the 64 KB limit and then ignored (NFR9.1), so no field reaches `runDraw`.
- `GET /o/:secret/draw` returns 200 with the confirmation page when the event is open with at least 3 people; 200 with the organizer page (locked view) when drawn; 200 with the organizer page in its too-few state when fewer than 3 (rules.md BR2.3). It never draws.
- The shared page response adds `Referrer-Policy: no-referrer`, `Cache-Control: no-store`, the baseline `Content-Security-Policy` and `X-Content-Type-Options: nosniff` to both (as built for every page).

## Pattern 2: Count-only warning (NFR1.2)

- A new `guests.countMissingRequired()` returns one integer (an answer that is empty after trimming counts as missing, matching `unansweredRequiredFrom` and `matchFor`). The page code receives only that integer, never ids or names, so the dialog and the confirmation page cannot leak who is missing. `renderDrawConfirm` receives only the event name, n and k, the same inputs as the dialog.
- Pure function `missingAnswersText(k)` in `src/logic/draw-rules.js` builds the sentence from k (empty string for 0).

## Pattern 3: No pairing on organizer pages (NFR1.1)

- `renderOrganizer` and the new `renderDrawConfirm` receive names only (as built); neither the draw block's `matchFor` nor any match query is called on their routes. The locked view is the existing bar text.
- Test helper scans the S2 HTML for "buying for", `data-testid="match`, and, per guest name, any other guest's name in the same `<li>`, `<p>` or `<tr>` as "buys for", "gives to", "→" or "buying".

## Pattern 4: Plain text everywhere (NFR3.1)

- The event name, n and k reach the HTML only through the escaping `html` tag in `src/pages/render.js`.
- The dialog's count text is rendered server-side into the dialog; the page script changes no text, so no `innerHTML` is involved. (If a count ever needs updating by script it uses `textContent`.)

## Pattern 5: Logging (NFR11.1)

- A refused draw returns `not-allowed` and is a normal 409 page: nothing logged.
- A thrown error inside the draw transaction propagates to the existing request fault handler, which writes one `log.error` line with the URL's secret masked as `***` and shows the `failed` page.
