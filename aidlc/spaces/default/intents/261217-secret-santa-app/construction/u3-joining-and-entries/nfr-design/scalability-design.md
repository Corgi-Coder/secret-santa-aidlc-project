# Scalability Design: U3 Joining and entries

Inputs: `construction/u3-joining-and-entries/nfr-requirements/scalability-requirements.md` (NFR10.1-NFR10.4, NFR6.3) and `reliability-design.md` in this folder.

The app holds one event of at most 20 people on one computer, served by one Node.js process with one SQLite file. U3 adds no cache, queue or second process.

## Ordering simultaneous requests

All changes go through `store.inTransaction` with `BEGIN IMMEDIATE`. SQLite lets one writer in at a time; others wait up to the existing `busy_timeout` of 5 seconds. Because `node:sqlite` is synchronous, a transaction also runs start to finish without the event loop switching to another request, so the 20-person check and the insert cannot interleave (NFR10.1, NFR10.2). The draw (U1's `runDraw`) takes the same lock, so any change either commits before it or sees `drawn` after it (NFR10.3).

## Load target

20 simultaneous field saves each hold the lock for well under 10 ms, so all 20 finish far inside NFR6.3's 5 seconds. The test sends them with `Promise.all` against the running test server.

## Limits that bound growth

| Limit | Where enforced |
|-------|----------------|
| 20 guests | `guests.join`, inside the transaction (BR1.3) |
| 20 questions | `event.addQuestion` (as built by U2) |
| 1,000 characters an answer, 64 KB a request | `logic/validate.js` and the server's body limit (as built) |
