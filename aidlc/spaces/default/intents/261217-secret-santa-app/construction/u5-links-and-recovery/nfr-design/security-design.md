# Security Design: U5 Links and recovery

Inputs: `construction/u5-links-and-recovery/nfr-requirements/security-requirements.md` (NFR1.1-NFR11.1), `construction/u5-links-and-recovery/functional-design/rules.md` (BR1.1-BR6.1), `inception/domain-design/decisions.md` (ADR-004), U1's `infrastructure-design/infrastructure-specification.md`, and the code as built (`src/server.js`: `organizerRoute`, `isCrossSiteFetch`, `hostAllowed`, `send()`, `carriesSecret`, the two listeners; `src/blocks/access.js`; `src/log.js`; `public/site.js`).

Revised 2026-12-23 after the owner's by-hand check: the numbered link list (Q5), the live update (Q4) and the theme (Q6).

## Pattern 1: Links behind the organizer secret, lookups removed (NFR2.1, NFR2.2)

- **S2 is the only place links appear.** It is the existing `GET /o/:secret` route behind `organizerRoute`, which resolves the organizer secret first and answers the identical not-found page for anything else.
- **The two lookup routes are deleted** from `src/pages/routes.js`: `GET /o/:secret/guests/:guestId/link` and `GET /o/:secret/link`. `matchRoute` then misses them, so they answer `notFound()` like any unknown address. `src/pages/guest-link.js` is deleted.
- **`crossSiteGet` is removed.** `organizerRoute`'s condition goes back to what U2 built:

```js
if (req.method !== 'GET' && isCrossSiteFetch(req.headers)) {
  return refuse();
}
```

- **S2 GET keeps opening from chat or mail**, as built. The secret is the protection.

## Pattern 2: Live secrets on S2, and nothing else (NFR1.1, NFR1.2)

- **One read for the list.** `renderOrganizer` gets `linkRows`: for each guest from `guests.listGuests()` (ordered by `orderForPicker`), `{ guestId, name, email, link }`. The links come from one new Access read, `access.liveGuestSecrets()`: `SELECT subject_id, secret FROM link_secret WHERE kind = 'guest'`, which gives a `Map` of guestId to secret. A guest with no live secret (a race with a withdrawal, NFR10.1) gets no row.
- **No match data.** The rows hold name, email and link only. S2 already holds no match (U4), and the matches table is not read on S2.
- **Building the link.** `settings.baseUrl + '/p/' + secret`, the builder S4 uses.
- **`personalSecretFor(guestId)`** is no longer used by any route. It stays in Access (C2 names it, and its tests stay), but nothing calls it from the pages.

## Pattern 3: The host check as a pure function (NFR2.3, NFR2.4, NFR2.5)

Unchanged from U5's first build. `src/logic/host-check.js` exports `FORWARDING_HEADERS` and `isHostRequest({ listener, remoteAddress, hostHeader, headerNames, boundPort })`; `respondHost` serves `/site.css`, `/site.js` and `GET /organizer` (when the check is TRUE) and `notFound()` for everything else. The main listener has no `/organizer` route.

## Pattern 4: Headers (NFR2.6)

As built. `send()` gives `no-store` to every HTML and JSON answer and `no-referrer` to `/o/`, `/p/`, `/deleted/` and `/organizer`. The CSP stays `default-src 'self'; script-src 'self'; style-src 'self'; …`; the theme needs no change to it (NFR4.2).

The live update's fetch is `fetch(location.pathname, { cache: 'no-store', credentials: 'same-origin', headers: { accept: 'text/html' }, signal })`, aborted after 8 seconds. It is same-origin, so it sends `Sec-Fetch-Site: same-origin`.

## Pattern 5: Plain text everywhere (NFR3.1)

- **On the server:** names, emails, links and the event name go through the `html` escaping template, as on every page.
- **In the page script (live update):** the answer is parsed with `new DOMParser().parseFromString(text, 'text/html')`. The parsed document is inert: its scripts do not run, and nothing in it is connected to the page. The script takes the element with each `data-live-part` and moves it in with `document.importNode(part, true)` and `replaceWith`. It never sets `innerHTML`, never builds an element from a value, and never builds a selector from user text: it finds parts only by the fixed `[data-live-part="…"]` and rows by `data-guest-id`, read with `getAttribute` and compared as strings, never put into a selector.
- **The answer is the server's own escaped page**, read from the same origin with the same secret, so it is no less trusted than the page first loaded.

## Pattern 6: Logging and the terminal (NFR11.1)

- **Refusals are not logged.** They are ordinary 404 answers.
- **Live updates are ordinary S2 reads.** They log nothing on success. A fault goes through `handleWith`'s existing `log.error`, which replaces `/o/` and `/p/` secrets with `***`.
- **Start-up lines** are written with `process.stdout.write` and never through `log`.

## Pattern 7: Links on a watched screen (threat model)

The warning above the list is the mitigation the owner chose (Q5 = A). The links are in read-only fields, so nothing opens by accident; following one takes a deliberate copy and paste.
