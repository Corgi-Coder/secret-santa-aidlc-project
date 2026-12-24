# Scalability Design: U5 Links and recovery

Inputs: `construction/u5-links-and-recovery/nfr-requirements/scalability-requirements.md` (NFR10.1, NFR10.2), `construction/u5-links-and-recovery/functional-design/rules.md` (BR1.4, BR5.1) and functional-spec.md (edge cases), and the store as built (`src/store.js`: one `node:sqlite` connection, synchronous calls, `inTransaction` with `BEGIN IMMEDIATE`).

Revised 2026-12-23: the lookups are gone, so the race to settle is S2's own render against a withdrawal or the draw.

## Pattern 5: S2 renders in one synchronous turn (NFR10.1, NFR10.2)

The app is one Node.js process with one synchronous database connection. S2's handler reads the event, the guest lists, the live secrets and the draw state with no `await` in between, so it runs to its end before any other request's handler starts.

- **A withdrawal at the same moment** runs in its own `inTransaction`, wholly before or wholly after the render. Before: the guest is not in the list. After: the row shows the old link, which then opens S7b ("This entry was removed"); the next live update removes the row.
- **A draw at the same moment** is wholly before or after: S2 shows the open bar or the drawn bar, never a mix. The link list is the same either way.
- **The join of guests and secrets** happens in memory after both reads in the same turn, so a guest with no live secret simply gets no row.

**The tests** run each pair in both orders and over HTTP 20 times with `Promise.all`, and check these outcomes. A code review checks the S2 handler has no `await`.

## Load

U5 adds no write. The live update adds one S2 read per open, visible S2 tab every 10 seconds. The organizer usually has one or two tabs open, so this is a few reads a minute against a page that renders in well under a millisecond.
