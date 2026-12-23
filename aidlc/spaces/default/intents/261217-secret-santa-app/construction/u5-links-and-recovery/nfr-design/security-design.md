# Security Design: U5 Links and recovery

Inputs: `construction/u5-links-and-recovery/nfr-requirements/security-requirements.md` (NFR1.1-NFR11.1), `construction/u5-links-and-recovery/functional-design/rules.md` (BR1.1-BR4.1), `inception/domain-design/decisions.md` (ADR-004), U1's `infrastructure-design/infrastructure-specification.md`, and the code as built (`src/server.js`: `organizerRoute`, `isCrossSiteFetch`, `hostAllowed`, `send()`, `carriesSecret`, the two listeners; `src/blocks/access.js`; `src/log.js`).

## Pattern 1: Lookups behind `organizerRoute` with a GET cross-site opt-in (NFR2.1, NFR2.2)

The two lookup routes are ordinary routes in `src/pages/routes.js`:

- `GET /o/:secret/guests/:guestId/link`, with `organizer: true, json: true, body: 'none', crossSiteGet: true`.
- `GET /o/:secret/link`, with `organizer: true, body: 'none', crossSiteGet: true`.

`organizerRoute` in `src/server.js` keeps its order: the secret first, then the cross-site check, then the body. Its cross-site condition becomes:

```js
if ((req.method !== 'GET' || route.crossSiteGet) && isCrossSiteFetch(req.headers)) {
  return refuse();
}
```

- **Only these two routes set the flag.** S2 and the confirmation pages still open from a link in another app, such as a chat app or mail.
- **What a refusal looks like.** The JSON route answers `NOT_FOUND_JSON` and the page route answers `notFound()`, so a refusal looks the same as a wrong secret.
- **Same-origin fetches pass.** The page script's fetch from S2 sends `Sec-Fetch-Site: same-origin`, so it passes. The no-script form sent from S2 is a same-origin navigation, so it passes too. A typed or pasted address sends `none`, which also passes.

## Pattern 2: Secrets only on demand (NFR1.1, NFR1.2)

- **The picker carries no secrets.** It renders `<option value="<guestId>">name (email)</option>`, and no secret is written into S2.
- **The handler.** It reads `guests.getGuest(guestId)` and then `access.personalSecretFor(guestId)`, synchronously with no `await` between them (Pattern 5 in `scalability-design.md`). It answers `{ name, link }` and nothing else: no match, no answers, no email.
- **Building the link.** The link is `settings.baseUrl + '/p/' + secret`, the same builder S4 uses.
- **New Access functions:**
  - `personalSecretFor(guestId)`: `SELECT secret FROM link_secret WHERE kind = 'guest' AND subject_id = ?`. A withdrawn guest has only a `removed` row, so it returns none.
  - `organizerSecret()`: `SELECT secret FROM link_secret WHERE kind = 'organizer'`.

## Pattern 3: The host check as a pure function (NFR2.3, NFR2.4, NFR2.5)

`src/logic/host-check.js` (new, pure) exports `FORWARDING_HEADERS` and `isHostRequest(facts)`:

```js
const LOCAL = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
export function isHostRequest({ listener, remoteAddress, hostHeader, headerNames, boundPort }) {
  if (listener !== 'host' || !LOCAL.has(remoteAddress)) return false;
  const host = String(hostHeader ?? '').toLowerCase();
  if (host !== `127.0.0.1:${boundPort}` && host !== `localhost:${boundPort}`) return false;
  return !headerNames.some((n) => FORWARDING_HEADERS.has(n) || n.startsWith('x-forwarded-') || n.startsWith('tailscale-'));
}
```

- **The forwarding headers.** `FORWARDING_HEADERS` holds `forwarded`, `via` and `x-real-ip`. The header names come from Node's lower-cased `req.headers` keys.
- **The bound port.** `boundPort` is `hostServer.address().port`, the port actually bound, read in the same way as `mainPort()` (R-06 of the functional review).
- **Access exposes it.** `access.isHostRequest(facts)` calls this function, as C2 names it. The final shape of `facts` is `{ listener, remoteAddress, hostHeader, headerNames, boundPort }`; "forwarding headers present" is worked out inside the function from `headerNames`. functional-spec.md "Additions to C2" and entities.md are updated to this shape (R-04).

The host-only listener's handler, `respondHost(req, path)`, replaces the U1 stub `async () => notFound()`. It works in this order:

1. `GET /site.css` and `GET /site.js` → `staticFile(path)`. These are public, hold no data, and the page needs them.
2. `GET /organizer` with `isHostRequest(facts)` TRUE → the host page.
3. Everything else → `notFound()`, the same S7a builder the main listener uses, so the bytes are identical.

**Unchanged:**
- The main listener has no `/organizer` route, so `matchRoute` misses it and the answer is `notFound()`.
- `hostAllowed` on the main listener is not touched.
- A Funnel request reaches only the main listener (U1 infrastructure design), so it can never meet `listener === 'host'`.

## Pattern 4: Headers (NFR2.6)

`send()` already gives `no-store` to every HTML and JSON answer. For `/o/` paths it already adds `no-referrer`, which covers both lookups. The one change: `carriesSecret` also matches the exact path `/organizer`, so the host page gets `Referrer-Policy: no-referrer`. The baseline `SECURITY_HEADERS` (CSP with `frame-ancestors 'none'`, `nosniff`) apply to every answer as built.

## Pattern 5: Plain text everywhere (NFR3.1)

- **On the server:** names, emails and the event name go through the `html` escaping template, as on every page.
- **In the page script:** the dialog sets the heading and warning text with `textContent`, and the field with `.value`. It never uses `innerHTML`.
- **Picker option values** are guest ids, which the server makes, and they are escaped anyway.

## Pattern 6: Logging and the terminal (NFR11.1)

- **Lookup refusals and host-page refusals are not logged.** They are ordinary 404 answers.
- **Faults go through `handleWith`'s existing `log.error`.** `src/log.js` already replaces `/o/` and `/p/` secrets with `***` and drops query strings. `/organizer` holds no secret in its path.
- **Start-up lines** (`observability-design.md`) are written with `process.stdout.write` and never through `log`.
