# Security Design: U3 Joining and entries

Inputs: `construction/u3-joining-and-entries/nfr-requirements/security-requirements.md` (NFR1.1-NFR11.1), `functional-design/functional-spec.md` (W1-W7, the C1 additions), `inception/contract-design/contract-summary.md` (cross-cutting rules, error kinds) and the code U1 and U2 built: `src/server.js` (`organizerRoute`, `isCrossSiteFetch`, `isJsonType`, `readBody`, `readForm`, the security headers and the `no-referrer` rule for secret addresses), `src/pages/render.js`'s escaping helper, `public/site.js` (`saveChange`, `serialSaver`, `wireDialog`).

## Pattern 1: one guard for every personal-link address (`guestRoute`)

U2's `organizerRoute` is the model. U3 adds its twin in `src/server.js`, used by every route marked `guest: true` (`GET /p/{secret}`, `GET /p/{secret}/welcome`, `POST /p/{secret}`, `PATCH /p/{secret}/fields/{field}`, `GET` and `POST /p/{secret}/withdraw`). In order, before any body is read:

1. **Resolve the secret** (`access.resolve`). `guest` → go on with the `guestId`. `removed` → answer by method, without reading the body: `GET` → S7b (200), `POST` → 303 to `/p/{secret}`, `PATCH` → `not-found` JSON (BR3.3, NFR2.1). Anything else (unknown, empty, organizer) → the identical S7a page, or `not-found` JSON for the JSON route (NFR2.1).
2. **Cross-site check for changes**: for every method but `GET`, `isCrossSiteFetch` (Sec-Fetch-Site only) refuses with the same not-found answer when `Sec-Fetch-Site` is present and is not `same-origin` or `none`. `Origin` is not read, because `no-referrer` pages send `Origin: null` (NFR2.3). The Origin-reading `isCrossSite` stays on the public join only, as U1 built it.
3. **Body**: the JSON route requires `isJsonType`, else `invalid` (NFR2.4); bodies go through the existing 64 KB `readBody` / `readForm` limit (NFR2.5); a JSON body that is not an object, or whose `value` is not a string, is `invalid`. Form routes ("Save changes", withdraw) read the body with `readForm` under the same limit; an over-size form answers the existing 400 too-large page. In `respondMain` the `guest` branch sits beside the `organizer` branch, before the generic cross-site check and form reading, so a `/p/` route never goes through the Origin-reading path.
4. **Handler** with `{ params, guestId, json | form }`. The guard's `guestId` replaces the old `guestFor` helper in `routes.js`, which saw only `kind: 'guest'`; `guestFor` is removed. The handler opens its own transaction and resolves the secret again inside it, so a withdrawal that committed between steps 1 and 4 turns a save into `not-found` and a second withdraw into the redirect (NFR10.4).

The `no-referrer` and `no-store` headers are already added by `send` for every `/p/` address and redirect to one (NFR2.2); the CSP and `nosniff` headers are already on every response (NFR2.5).

## Pattern 2: the field name is a lookup key only

`PATCH /p/{secret}/fields/{field}`: `field` is compared with the fixed strings `name` and `email`, or must be `answer-` followed by the id of a current question found by exact lookup in `event.listQuestions()`. Anything else is `not-found` (NFR3.2). The id is never put into query text (parameters only), a selector or a script. On S5, each input carries `data-save-url` built by the server from the stored question id, and the page script reads that attribute; it never builds a selector from typed text.

## Pattern 3: plain text everywhere

S3, S5, the withdraw confirmation page and S7b are built with the existing `html` tagged template, which escapes every value (NFR3.1). S5 field values go into `value` attributes through the same helper. The C-04 withdraw text is filled by the page script with `textContent` from a `data-event-name` attribute; the stored value returned by a save is put back with `.value`, never `innerHTML`.

## Pattern 4: only one's own data

S5's handler reads by the resolved `guestId` only (`guests.getGuest`, `guests.getAnswers`, `guests.unansweredRequired`) (NFR1.2). S3 calls `guests.countGuests()` only, never a list (NFR1.1). S7b and the withdraw confirmation page receive only the event name and id. A field save answers `{ "value": <stored> }` and nothing else.

## Pattern 5: withdrawal leaves nothing personal

`guests.removeGuest` (as built) deletes answers and the guest and calls `access.revokePersonalSecret`, which keeps only `secret`, `kind = removed` and `subject_id`. With `PRAGMA secure_delete = ON` (as built by U2) the deleted rows are overwritten in the database pages (NFR8.1). The test runs `store.compact()` (built by U2) and then byte-searches the database and `-wal` files.

## Pattern 6: logging

Refusals return their answer without logging. The existing fault path logs one line with the address's secret replaced by `***` (NFR11.1). No new log call is added.

## Threats and answers

| Threat | Answer |
|--------|--------|
| Guessing another guest's link | 128-bit secrets (as built); unknown secret → identical S7a |
| A removed link reopening the entry | Guard step 1 sends `removed` to S7b/redirect/404 before any handler |
| Another site making a guest's browser save or withdraw | Guard step 2 (Sec-Fetch-Site) |
| Markup in a name or answer running for another person | Pattern 3 |
| The event page revealing who joined | Pattern 4 (count only) |
| A crafted field name reaching a query or selector | Pattern 2 |
