# Reliability Design: U5 Links and recovery

Inputs: `construction/u5-links-and-recovery/nfr-requirements/reliability-requirements.md` (NFR7.1, NFR7.2, NFR8.1, NFR9.1, NFR12.1, NFR12.2, NFR13.1), team practices (Testing Posture), `inception/domain-design/decisions.md` (ADR-004), and the code as built (`src/server.js` `main()`, `createApp().listen()`). Revised 2026-12-23 after the owner's by-hand check (the link list and the live update).

## Two ways back (NFR7.1)

- **Terminal:** `main()` already waits for both listeners before printing its running line, and a failure on either stops the app with its one-line message (as built). After the running line it prints the organizer-link lines (`observability-design.md`).
- **Host page:** the host page answers whenever the app is running.
- **If the host port cannot be bound:** the app does not start, so the owner is never left with a running app and no way back.

## Read-only (NFR7.2, NFR8.1)

- **Writes nothing.** S2 with the link list, its live updates and the host page call only `get`/`all` on the store, never `run` or `inTransaction`.
- **Test:** wraps `store` in a proxy that counts `run` and `inTransaction` calls, and expects zero after 20 S2 loads and 20 `/organizer` loads (the WAL file hides file-level changes).
- **Nothing new stored.** After U2's delete, `organizerSecret()` returns none, so the host page shows the no-event text; an open S2's next live update gets 404 and reloads.

## Odd answers to the live update (NFR9.1)

- **Untrusted page text.** The live update treats the answer as text to parse. A missing `data-live-part`, a status other than 200 or 404, or a thrown fetch leaves the page as it is and writes nothing; the next check tries again.
- **No error shown.** A failed check is silent (BR5.1); if the app is stopped, the page keeps what it shows.
- **The removed lookups** take no input any more; their old addresses are unknown paths (S7a).

## Test-first and pure logic (NFR12.1, NFR12.2)

**Pure modules, tested directly:**
- `src/logic/host-check.js`: `isHostRequest`, `FORWARDING_HEADERS`.
- `orderForPicker` in `src/logic/names.js` (now orders the link list).
- The live update's choice logic, `planLiveUpdate({ current, next, focusInside, dialogOpen })` in `public/site.js`: given the last server HTML and the new one for each part, it answers which parts to replace, skip or reload for. It is pure and tested directly; `wireLiveUpdate` takes its clock, visibility, fetch and parser as passed-in values.
- `startupLines({ baseUrl, hostPort, organizerSecret })` in `src/logic/startup.js` (new). It returns the lines to print.

Each test is written first and seen failing. The full suite with the 80% floor is the done-check.

## No new tools (NFR13.1)

Node built-ins only. `package.json` keeps no dependencies.
