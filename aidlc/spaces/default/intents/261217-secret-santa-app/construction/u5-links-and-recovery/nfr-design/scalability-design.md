# Scalability Design: U5 Links and recovery

Inputs: `construction/u5-links-and-recovery/nfr-requirements/scalability-requirements.md` (NFR10.1, NFR10.2), `construction/u5-links-and-recovery/functional-design/rules.md` (BR1.2), and the store as built (`src/store.js`: one `node:sqlite` connection, synchronous calls, `inTransaction` with `BEGIN IMMEDIATE`).

## Pattern 5: Two synchronous reads in one turn (NFR10.1, NFR10.2)

The app is one Node.js process with one synchronous database connection. A request handler that calls the store with no `await` in between runs to its end before any other request's handler starts. The lookup handler is written that way:

```js
handle: ({ params }) => {               // no async, no await
  const guest = guests.getGuest(params.guestId);
  const secret = guest ? access.personalSecretFor(guest.guestId) : null;
  return guest && secret ? jsonAnswer(200, { name: guest.name, link: personalLink(secret) }) : refusal(NOT_FOUND_JSON);
}
```

**A withdrawal at the same moment** runs in its own `inTransaction`, wholly before or wholly after the lookup:

- **Before:** the guest is gone and the lookup answers 404.
- **After:** the lookup answered the live secret, which the withdrawal then turns into a `removed` marker. The link then opens S7b ("This entry was removed").

**A draw at the same moment** changes no secret, so the link is the same either way.

**The tests** send each pair together 20 times and check these outcomes. The code review checks the handler has no `await`.

## Load

U5 adds no write and no new limit. The busiest case, the organizer looking up all 20 links one after another, is 40 indexed reads.
