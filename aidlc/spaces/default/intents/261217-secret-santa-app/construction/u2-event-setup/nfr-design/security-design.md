# Security Design: U2 Event setup

Inputs: `construction/u2-event-setup/nfr-requirements/security-requirements.md` (NFR1.1-NFR11.4), `functional-design/functional-spec.md` and `rules.md`, `inception/contract-design/contract-summary.md` and U1's security design (server shell: security headers, escaping helper, body limit, cross-site rule, static-file map). No questions: every choice follows from the requirements and U1's design.

## Authorization: one guard for every organizer address

Every U2 route lives under `/o/{organizerSecret}/…` (except the leftover-backups page) and goes through the same first step U1's organizer page uses: `access.resolve(secret)` must answer `{ kind: organizer }`. Anything else ends the request with the shared not-found answer: the S7a page for page requests, `{ "error": "not-found" }` with status 404 for JSON requests (NFR2.1). The guard runs before any body is read or any block function is called, so a wrong secret changes nothing and costs nothing.

The routes table gets one helper, `organizerRoute(handler)`, that wraps every U2 handler with: the secret guard, the cross-site check (below) and the content-type check for JSON. It does not open the transaction: each handler calls `store.inTransaction` itself around its reads and writes, so the delete handler can run its transaction and then the compaction, which SQLite cannot run inside a transaction (reliability-design.md). Re-checking the secret inside each transaction keeps a racing delete safe. A handler written without the wrapper is not reachable, because routes are registered only through the table.

## Cross-site changes (NFR2.3)

Same rule as U1's: under `/o/` the secret is the protection. In addition, every U2 change (PATCH, POST, PUT, DELETE, and the delete form post) is refused as not-found when `Sec-Fetch-Site` is present and is neither `same-origin` nor `none`. `Origin` is not read under `/o/`, because the `no-referrer` policy makes browsers send `Origin: null` on the app's own requests. Missing `Sec-Fetch-Site` (older browsers, tests) is accepted.

## Input handling (NFR2.4, NFR2.5, NFR9.1)

- JSON saves need `Content-Type: application/json` (parameters such as `charset` allowed); anything else is `invalid` before parsing.
- U1's 64 KB body limit applies to every request; a larger body is refused `invalid` without reading the rest.
- JSON is parsed into plain objects; only the expected keys (`value`, `text`, `required`, `takingPart`) are read, and each is type-checked (`string` or `boolean`). Unknown keys are ignored.
- Trimming and length counting use U1's shared validation (code points after trimming) with the new limits added to the same table: expectations 2,000, question wording 1-200.

## Output (NFR1.1, NFR1.2, NFR3.1, NFR3.2)

- Every page piece goes through U1's one escaping helper. New render functions: S8, the S2 sections (Who has joined, take part, expectations, questions, after the party), the organizer-mode join form, the delete confirmation page and the leftover-backups page.
- The Who has joined section takes its data from a dedicated read `guests.listNames()` returning `{ name, joinedAt }` only, so answers and emails never reach the render function (NFR1.1). The take-part answer is built from `organizerGuest() !== none` and the stored choice only.
- The page script (`public/site.js`) sets text with `textContent` only, builds new question rows by cloning a server-rendered `<template>`, and stores each row's questionId in a `data-question-id` attribute that it reads back only to build the save address (`encodeURIComponent`). It never builds a selector from a value; rows are found by walking from the event's target element.
- The C-04 dialog texts are filled by the script with `textContent` from the row's stored wording.

## Headers (NFR2.2, NFR2.5)

U1's shell already adds `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy: no-referrer` with `Cache-Control: no-store` for paths under `/o/` and `/p/`. U2 adds `/deleted/` to that path list. JSON answers go through the same shell, so they get the same headers. No inline script or style: the dialogs are native `<dialog>` elements in the server-built page, opened by `site.js`.

## The leftover-backups page (NFR2.6)

The delete creates a token with U1's `makeToken` (128 bits, URL-safe) and keeps `{ token, fileNames }` in one in-memory slot of the server shell, replaced by the next delete and cleared when an event is created, when the app restarts, or 24 hours after the delete, whichever comes first (the names stay in the error log after that). `/deleted/{token}` compares the token with the held one in constant time and shows the names; anything else gets S7a.

## Erasure (NFR8.1)

See reliability-design.md, "Delete event sequence". Security-relevant points: the store is compacted and the write-ahead log is checkpointed with truncation, so neither the database file nor its `-wal` file keeps deleted pages; only files matching the backup command's name pattern are removed; file names are logged, contents never read (NFR11.4).

## Threat checklist

| Threat | Control |
|--------|---------|
| Guessing an organizer address | 128-bit secret (U1); identical S7a for every wrong case |
| A guest using their personal link on `/o/` routes | `resolve` answers `guest`, so the guard refuses |
| Another site making the organizer's browser delete the event | Secret in the path plus the `Sec-Fetch-Site` check |
| Markup in a question reaching guests' pages | Escaping helper on every page; `textContent` in the script; strict CSP |
| Answers or emails leaking to S2 | Names-only read for S2 |
| Deleted data left on disk | Compaction plus truncating checkpoint; backup copies removed |
| Leftover file names seen by others | Random one-time token address |
