# Security Requirements: U5 Links and recovery

Inputs: `inception/requirements-analysis/requirements.md` (NFR1, NFR2, NFR3, NFR11), `inception/domain-design/decisions.md` (ADR-004), `inception/contract-design/contract-summary.md` (cross-cutting rules, C1 `/organizer`, `/o/{organizerSecret}/guests/{guestId}/link`), `construction/u5-links-and-recovery/functional-design/` (functional-spec.md, rules.md BR1.1-BR4.1), U1's `infrastructure-design/infrastructure-specification.md` (two listeners), and the baseline U1-U4 built (the escaping helper, the page security headers, the 64 KB request limit, `organizerRoute` with its Sec-Fetch-Site check, the main listener's Host check). No new questions: every target comes from the inception NFRs, ADR-004 and U5's design.

## Model

U5 hands out secrets on purpose, so the threats are about handing them to the wrong person:

- **Personal link to a non-organizer.** Someone without the organizer link gets a guest's personal link, and with it that guest's match.
- **Organizer link to a guest.** A guest reaches the hosting-computer page through Funnel and gets the organizer link.
- **Organizer link to another website.** A website the owner visits reads the hosting-computer page through the owner's own browser: DNS rebinding, or a cross-site fetch.
- **Secrets left behind.** Secrets leak into the error log, the browser cache or a Referer header.
- **Matches on the organizer page.** The organizer page starts listing matches.

## Requirements

| ID | Requirement | How it is checked |
|----|-------------|-------------------|
| NFR1.1 | Before and after the draw, S2's HTML, the link lookup answer and the no-script link page hold no recipient name, pairing or match data. The lookup answers only `{ name, link }` (BR1.1, BR1.5) | Test: after a draw with 3 and with 20 guests, S2 and the lookup for each guest hold no other guest's name next to "buys for", "buying", "gives to" or "→", and the JSON has exactly the keys `name` and `link` |
| NFR1.2 | S2's HTML holds no personal secret; the picker's option values are guest ids. A link appears only in answer to one lookup (BR1.5) | Test: S2 with 5 guests contains none of their 22-character secrets |
| NFR2.1 | Both lookup addresses (`/o/{s}/guests/{id}/link` and `/o/{s}/link?guest=`) resolve the organizer secret first. A personal, removed, unknown or missing secret gets the identical not-found answer and reveals nothing about the guest id (BR1.2) | Test: each with a personal secret, a wrong secret and none; an unknown guest id with a good secret answers 404 |
| NFR2.2 | Both lookup addresses refuse a request whose `Sec-Fetch-Site` is present and not `same-origin` or `none`, with the not-found answer, even though they are GETs. Today `organizerRoute` checks cross-site only for methods other than GET, so U5 adds a route flag that turns the check on for these two GET routes only; every other organizer GET (S2, the confirmation pages) keeps opening as today (BR1.2) | Test: `Sec-Fetch-Site: cross-site` and `same-site` on each lookup get 404 with no link in the body; `same-origin` and `none` get the link; `GET /o/{s}` with `cross-site` still opens S2 |
| NFR2.3 | `/organizer` answers 200 only when `isHostRequest` is TRUE: host listener, remote address `127.0.0.1`, `::1` or `::ffff:127.0.0.1`, Host exactly `127.0.0.1:<bound host port>` or `localhost:<bound host port>`, and no forwarding header (Forwarded, Via, X-Forwarded-*, X-Real-IP, Tailscale-*). Every other case gets the S7a page, byte for byte the same as for an unknown address (BR2.1, BR2.4, ADR-004) | Request tests: BR4.1 cases (1)-(3) (main port from 127.0.0.1 with and without each forwarding header; host port with a good Host gets 200; host port with a foreign Host or a forwarding header gets S7a), plus each forwarding header on its own, plus `Host: evil.example:<port>` and `Host: 127.0.0.1:<other port>`. Case (4) is the existing start-up test; case (5) is the by-hand check |
| NFR2.4 | The main listener (the only one Funnel reaches) never serves `/organizer`: from `127.0.0.1`, with or without forwarding headers, it answers S7a (AC6.2.2) | Test, plus the by-hand Funnel check from a phone |
| NFR2.5 | The host-only listener serves only `GET /organizer`, `/site.css` and `/site.js`; every other path and method gets S7a (BR2.4). The two static files skip the host check on purpose: they are the same public files the main listener serves, hold no data or secret, and the host page needs them | Test: `POST /organizer`, `GET /`, `GET /o/<secret>` on the host port |
| NFR2.6 | The lookup JSON, the no-script link page and `/organizer` send `Cache-Control: no-store`, `Referrer-Policy: no-referrer`, the baseline `Content-Security-Policy` and `X-Content-Type-Options: nosniff`. The response step is extended so `/organizer` gets `no-referrer` too (BR2.2) | Test: headers on all three |
| NFR3.1 | Guest names and emails in the picker, the dialog, the no-script page and the event name on the host page are inserted as plain text: by the escaping helper on the server, and by `textContent` / `value` in the page script | Test: a guest named `<b>x</b><script>alert(1)</script>` shows as text in the picker, the dialog (script test) and the page |
| NFR11.1 | Lookups and host-page refusals are not logged. A fault on these addresses writes one error-log line with secrets replaced by `***` and no name or email. The start-up lines with the organizer link go to standard output only, never to the error log file (BR3.1) | Test: error log after refusals, after a forced fault, and after start-up with an event |

## Out of scope for U5

- Creating, revoking or rotating secrets (U1, U3).
- The draw (U1, U4).
- Deleting the event (U2).
- Rotating the organizer secret when it may have leaked: not offered in this release.
