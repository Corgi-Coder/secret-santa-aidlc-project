# Reliability Design: U5 Links and recovery

Inputs: `construction/u5-links-and-recovery/nfr-requirements/reliability-requirements.md` (NFR7.1, NFR7.2, NFR8.1, NFR9.1, NFR12.1, NFR12.2, NFR13.1), team practices (Testing Posture), `inception/domain-design/decisions.md` (ADR-004), and the code as built (`src/server.js` `main()`, `createApp().listen()`).

## Two ways back (NFR7.1)

- **Terminal:** `main()` already waits for both listeners before printing its running line, and a failure on either stops the app with its one-line message (as built). After the running line it prints the organizer-link lines (`observability-design.md`).
- **Host page:** the host page answers whenever the app is running.
- **If the host port cannot be bound:** the app does not start, so the owner is never left with a running app and no way back.

## Read-only (NFR7.2, NFR8.1)

- **Writes nothing.** The lookups, the no-script page and the host page call only `get`/`all` on the store, never `run` or `inTransaction`.
- **Test:** wraps `store` in a proxy that counts `run` and `inTransaction` calls, and expects zero after 10 of each request (R-02: the WAL file hides file-level changes).
- **Nothing new stored.** After U2's delete, `organizerSecret()` returns none, so the host page shows the no-event text and every old lookup answers 404.

## Odd input (NFR9.1)

- **Guest id length.** `guestId` (path) and `guest` (query) are taken as strings and checked for length 1-64 before any query. Anything else answers 404.
- **Repeated query field.** `URLSearchParams.getAll('guest')` with more than one value answers 404.
- **No error path.** Unknown ids are an ordinary miss, never an exception.

## Test-first and pure logic (NFR12.1, NFR12.2)

**Pure modules, tested directly:**
- `src/logic/host-check.js`: `isHostRequest`, `FORWARDING_HEADERS`.
- `orderForPicker` in `src/logic/names.js`.
- `startupLines({ baseUrl, hostPort, organizerSecret })` in `src/logic/startup.js` (new). It returns the lines to print.

Each test is written first and seen failing. The full suite with the 80% floor is the done-check.

## No new tools (NFR13.1)

Node built-ins only. `package.json` keeps no dependencies.
