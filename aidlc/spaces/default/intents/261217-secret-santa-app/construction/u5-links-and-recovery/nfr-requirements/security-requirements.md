# Security Requirements: U5 Links and recovery

Inputs: `inception/requirements-analysis/requirements.md` (NFR1, NFR2, NFR3, NFR11), `inception/domain-design/decisions.md` (ADR-004), `inception/contract-design/contract-summary.md` (cross-cutting rules, C1 `/organizer`, `/o/{organizerSecret}/guests/{guestId}/link`), `construction/u5-links-and-recovery/functional-design/` (functional-spec.md, rules.md BR1.1-BR6.1, revised 2026-12-23 after the owner's by-hand check), U1's `infrastructure-design/infrastructure-specification.md` (two listeners), and the baseline U1-U4 built (the escaping helper, the page security headers, the 64 KB request limit, `organizerRoute` with its Sec-Fetch-Site check, the main listener's Host check). No new questions: every target comes from the inception NFRs, ADR-004 and U5's design.

## Model

U5 hands out secrets on purpose, so the threats are about handing them to the wrong person:

- **Personal link to a non-organizer.** Someone without the organizer link gets a guest's personal link, and with it that guest's match.
- **Organizer link to a guest.** A guest reaches the hosting-computer page through Funnel and gets the organizer link.
- **Organizer link to another website.** A website the owner visits reads the hosting-computer page through the owner's own browser: DNS rebinding, or a cross-site fetch.
- **Secrets left behind.** Secrets leak into the error log, the browser cache or a Referer header.
- **Links on a watched screen.** S2 now shows every personal link (Q5 = A); someone looking at the organizer's screen can see them. The warning above the list is the mitigation.
- **Matches on the organizer page.** The organizer page starts listing matches.

## Requirements

| ID | Requirement | How it is checked |
|----|-------------|-------------------|
| NFR1.1 | Before and after the draw, S2's HTML, including each live-update answer (the same page), holds no recipient name, pairing or match data (BR1.1, BR1.5) | Test: after a draw with 3 and with 20 guests whose names are all distinct, S2 holds no text of the form "buying for" or "→" next to a name, no `recipient` or `match` field, and the same HTML (apart from the draw bar) as a render that ignores the matches table |
| NFR1.2 | S2 shows each joined guest's current personal link, and only on S2, which needs the organizer secret, is never cached and sends no Referer. A withdrawn guest's old secret never appears. One warning above the list says opening a link shows that guest's match (BR1.1, BR1.5, Q5 = A) | Test: S2 with 5 guests holds each live secret once, inside its own row; a withdrawn guest's old secret is absent; the warning text is present |
| NFR2.1 | S2 and therefore the link list resolve the organizer secret first; a personal, removed, unknown or missing secret gets the identical not-found answer (BR1.2) | Test: S2 with a guest secret, a removed secret and nonsense gets S7a with no link in the body |
| NFR2.2 | The removed lookup addresses (`/o/{s}/guests/{id}/link`, `/o/{s}/link?guest=`) answer the identical S7a. The `crossSiteGet` route flag, used only by them, is removed; `organizerRoute` checks cross-site for methods other than GET only, as U2 built it. S2 GET still opens from a link in chat or mail (BR1.2) | Test: both old addresses get S7a with the organizer secret; `GET /o/{s}` with `Sec-Fetch-Site: cross-site` still opens S2; code review: no `crossSiteGet` left |
| NFR2.3 | `/organizer` answers 200 only when `isHostRequest` is TRUE: host listener, remote address `127.0.0.1`, `::1` or `::ffff:127.0.0.1`, Host exactly `127.0.0.1:<bound host port>` or `localhost:<bound host port>`, and no forwarding header (Forwarded, Via, X-Forwarded-*, X-Real-IP, Tailscale-*). Every other case gets the S7a page, byte for byte the same as for an unknown address (BR2.1, BR2.4, ADR-004) | Request tests: BR4.1 cases (1)-(3) (main port from 127.0.0.1 with and without each forwarding header; host port with a good Host gets 200; host port with a foreign Host or a forwarding header gets S7a), plus each forwarding header on its own, plus `Host: evil.example:<port>` and `Host: 127.0.0.1:<other port>`. Case (4) is the existing start-up test; case (5) is the by-hand check |
| NFR2.4 | The main listener (the only one Funnel reaches) never serves `/organizer`: from `127.0.0.1`, with or without forwarding headers, it answers S7a (AC6.2.2) | Test, plus the by-hand Funnel check from a phone |
| NFR2.5 | The host-only listener serves only `GET /organizer`, `/site.css` and `/site.js`; every other path and method gets S7a (BR2.4). The two static files skip the host check on purpose: they are the same public files the main listener serves, hold no data or secret, and the host page needs them | Test: `POST /organizer`, `GET /`, `GET /o/<secret>` on the host port |
| NFR2.6 | S2 and `/organizer` send `Cache-Control: no-store`, `Referrer-Policy: no-referrer`, the baseline `Content-Security-Policy` and `X-Content-Type-Options: nosniff` (as built; `/organizer` gets `no-referrer` from U5's first build) (BR1.2, BR2.2) | Test: headers on both; script test: the live update requests the page's own path, same origin, with `cache: 'no-store'` and `credentials: 'same-origin'` |
| NFR3.1 | Guest names, emails and links in the list, and the event name on the host page, are inserted as plain text by the escaping helper on the server. The live update takes parts of the server's own escaped page and sets only text and the disabled state itself, so the page script builds no markup and no selector from user text (BR5.1) | Test: a guest named `<b>x</b>"'` and an email with `&` show as text in the list; script test: after an update with such a guest, the list holds the escaped text and no new element from it |
| NFR11.1 | Refusals on S2 and the host page are not logged. A fault writes one error-log line with secrets replaced by `***` and no name or email. The live update's repeated reads write nothing to the log when they succeed. The start-up lines go to standard output only (BR3.1, BR5.1) | Test: error log after refusals, after 20 updates, after a forced fault, and after start-up with an event |

## Out of scope for U5

- Creating, revoking or rotating secrets (U1, U3).
- The draw (U1, U4).
- Deleting the event (U2).
- Rotating the organizer secret when it may have leaked: not offered in this release.
