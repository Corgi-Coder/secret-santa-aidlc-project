# Security Requirements: U1 Walking skeleton

Inputs: `inception/requirements-analysis/requirements.md` (NFR1-NFR3, NFR8, NFR9, NFR11), `inception/contract-design/contract-summary.md` (cross-cutting rules), `construction/u1-walking-skeleton/functional-design/rules.md` (BR2.x, BR4.4, BR5.x), `tech-stack-decisions.md` and project rules.

## Model

There are no accounts. Access is by possession of a link secret (NFR2): the organizer secret opens the organizer pages, a personal secret opens one guest's pages, and the event link opens only the event page and join form. The threats that matter for a party app on a home computer: someone guessing or finding a link, typed text running as code in another person's browser, a guest seeing another guest's match, and personal data leaking into logs or to outside services.

## Requirements

| ID | Requirement | How it is checked |
|----|-------------|-------------------|
| NFR1.1 | A personal link after the draw shows only that giver's match; the match lookup takes only the giver's own id (BR4.4) | Test: with 4 guests drawn, each S6 page contains exactly one recipient name and no other guest's answers |
| NFR1.2 | The organizer page never shows answers or matches, before or after the draw (BR5.8) | Test: S2 after the draw contains no recipient pairing and no answer text |
| NFR2.1 | Organizer secrets, personal secrets and the event id are 16 bytes (128 bits) from the secure random source, written as 22 URL-safe characters; a collision is drawn again (BR2.1) | Test: format and length; 1,000 secrets are all different |
| NFR2.2 | An organizer secret opens only `/o/…`, a personal secret only `/p/…`; everything else gets the identical S7a page with status 404 (BR2.2, BR2.3) | Test: swapping the kinds, an unknown secret and an unknown event id give byte-identical bodies |
| NFR2.3 | Every response under `/o/` and `/p/` sends `Referrer-Policy: no-referrer` and `Cache-Control: no-store` (BR2.5) | Test: headers on every such response |
| NFR2.4 | The event link carries no secret and opens neither the organizer page nor an entry | Test: S3 contains no organizer or personal link |
| NFR2.5 | Secrets are compared only by lookup in the data store, never by building one from another value | Code review |
| NFR3.1 | Every value from a person or the store goes into a page through one escaping helper that turns `& < > " '` into character references; no page is built by joining raw values | Test: the string `<b>x</b><script>alert(1)</script>` in every field appears as text in every page that shows it |
| NFR3.2 | Every page sends `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'` and `X-Content-Type-Options: nosniff`; no inline script or style | Test: headers on every page |
| NFR3.3 | Values are never used in a CSS selector or in script; the small page script reads only fixed `data-testid` and id values | Code review |
| NFR8.1 | Only the fields in entities.md are stored; no analytics, fonts, scripts or calls to outside services | Test: pages reference only the app's own files; code review |
| NFR9.1 | Every limit in NFR9 is enforced by the server after trimming, whatever the browser sends (BR1.1-BR1.2, BR3.1-BR3.3) | Tests at and one over each limit |
| NFR9.2 | A request body over 64 KB is refused as `invalid` without reading the rest; unknown form fields are ignored | Test |
| NFR11.1 | Logs never contain names, emails, answers, expectations or secrets; any secret in a logged address becomes `***` (BR2.5, BR5.7) | Test: force a fault on a `/p/…` request and check the log line |

## Out of scope for U1

The hosting-computer check (U5) and the guest route's encryption in transit (Infrastructure Design). By default the app listens only on `127.0.0.1` (NFR7.3); any other listening address is an explicit setting. The skeleton's other-device check uses the guest route fixed in Infrastructure Design.

## Length counting

All NFR9 limits count characters as a person sees them (Unicode code points after trimming), not bytes or UTF-16 units.
