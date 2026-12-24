# Scalability Design: U4 Draw rules

Inputs: `construction/u4-draw-rules/nfr-requirements/scalability-requirements.md` (NFR10.1-NFR10.3), `functional-design/rules.md` (BR3.1, BR3.2) and the store as built (`store.inTransaction(fn)` runs `fn` synchronously inside `BEGIN IMMEDIATE`).

## Pattern: check-then-write inside one immediate transaction

- The draw route calls `store.inTransaction(() => draw.runDraw())`. `runDraw` reads the status and the guest list after the write lock is taken, so whatever committed first (another draw, a join, a withdrawal) is what it sees.
- Joins (U1/U3) and withdrawals (U3) already run the same way and check `drawn` inside their own transaction.
- Because every transaction is synchronous inside one Node process, two requests never interleave inside a transaction; requests that arrive together each run their whole transaction before the other starts, in an order that is not guaranteed; the tests therefore cover both orders.

## Tests (both orders, no timing)

| ID | Order 1 | Order 2 | Always |
|----|---------|---------|--------|
| NFR10.1 | draw, draw | (same) | first 303, second 409 already-drawn; match rows = guests |
| NFR10.2 | join, draw | draw, join | join-first: joiner has a match; draw-first: join refused closed, not a guest; match rows = guests |
| NFR10.3 | withdraw, draw | draw, withdraw | withdraw-first with 4 people: 3 matched, leaver unmatched; with 3 people: draw refused too-few, no matches; draw-first: withdraw refused drawn, guest matched |

Each pair is also sent with `Promise.all` over real HTTP 20 times on fresh databases to show the server-level outcome matches one of the two orders. U1's existing two-connection test covers waiting on the write lock (busy_timeout 5000).
