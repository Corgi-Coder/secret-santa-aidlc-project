# Business Rules: U5 Links and recovery

Inputs: `inception/requirements-analysis/requirements.md` (FR2.5, FR7.1, NFR1, NFR2, NFR3, NFR4, NFR11), `inception/user-stories/stories.md` (US6.1, US6.2), `inception/domain-design/decisions.md` (ADR-004), `inception/contract-design/contract-summary.md` (C1 `GET /organizer`, `GET /o/{organizerSecret}/guests/{guestId}/link`; C2 `personalSecretFor`, `organizerSecret`, `isHostRequest`), `inception/refined-mockups/` (mockups.md S2 "Lost a link?", "<name>'s personal link" dialog, hosting-computer notice; interaction-spec.md C-06), U1's `infrastructure-design/infrastructure-specification.md` (two listeners, the `isHostRequest` rule), the code U1-U4 built, and `functional-design-questions.md` (Q1-Q3). Wording comes from the refined mockups; wording marked "(new)" has no mockup source.

```yaml
rules:
  # Group 1: Re-sharing a guest's personal link (US6.1)
  - id: BR1.1
    statement: The organizer page's "Lost a link?" section lists every joined guest as "name (email)", before and after the draw, and never lists matches.
    category: policy
    applies_to: S2 "Lost a link?" (C-06)
    trigger: organizer page shown
    logic: IF no Guest exists THEN show "No one has joined yet." and no picker. OTHERWISE show a labelled select "Guest" with one option per Guest, "name (email)", the organizer's own entry included, in the order of Who has joined (U2 BR3.1, by name ignoring case and accents), then by email for equal names; and a Show their link button. The option's value is the guestId, never a secret. The section stays the same after the draw (AC4.4.2) and shows no match, no secret and no answer.
    violation: none (display rule)
    source: [FR7.1, AC6.1.2, AC6.1.3, NFR1]
  - id: BR1.2
    statement: Show their link returns the chosen guest's name and current personal link only to a request carrying the organizer secret.
    category: authorization
    applies_to: GET /o/{organizerSecret}/guests/{guestId}/link
    trigger: Show their link pressed (scripts on)
    logic: Run the organizer route checks (secret first, then the cross-site check, as for every /o/ address). IF the secret is not the organizer secret THEN the not-found answer. IF guestId names no Guest, or the Guest has no live guest secret (withdrawn) THEN 404 JSON not-found. OTHERWISE 200 JSON { name, link } where link is the base address, "/p/" and the guest's live secret. The answer is not cached (no-store) and carries no Referer-bearing link. Before and after the draw alike.
    violation: not-found (404)
    source: [FR7.1, AC6.1.1, AC6.1.3, NFR2]
  - id: BR1.3
    statement: The personal link is shown in a dialog with Copy and the warning that opening it shows whom the guest buys for.
    category: policy
    applies_to: S2 "<name>'s personal link" dialog (C-04 shape)
    trigger: BR1.2 answered 200
    logic: Open a dialog titled "<name>'s personal link" with a read-only field holding the link, a Copy button (C-02 behaviour as built, which says "Copied"), the text "Send this only to <name>. If you open it yourself, you'll see who <name> is buying for." and Close. Name and link are inserted as plain text. It is a native modal dialog opened with showModal, labelled by its heading, with focus first on the link field; Copy reports "Copied" in a polite live region (as C-02 is built); the two failure texts below sit in a role="alert" region in the section (NFR4). Close or Escape closes it and returns focus to Show their link. IF BR1.2 answered 404 THEN show in the section, in an alert, "That guest is no longer in the event. Reload the page to see who has joined." (new). IF the request fails for another reason THEN show "Couldn't get the link. Try again." (new).
    violation: none (interaction rule)
    source: [FR7.1, AC6.1.1, NFR3, NFR4]
  - id: BR1.4
    statement: Without scripts, Show their link opens a page with the same text, and its Back link returns to the organizer page.
    category: policy
    applies_to: GET /o/{organizerSecret}/link?guest={guestId}
    trigger: the picker's form sent with scripts off
    logic: The picker is a GET form to /o/{organizerSecret}/link with field "guest". With the same checks as BR1.2, show a page headed "<name>'s personal link" with the field, Copy (works only with scripts), the warning text and a "Back to the organizer page" link. IF the guest is unknown or withdrawn THEN show the organizer page with the BR1.3 not-in-event text at the top (status 404). The page is not cached and sends no Referer.
    violation: not-found (404)
    source: [FR7.1, AC6.1.1]
  - id: BR1.5
    statement: Re-sharing never reveals a match on the organizer page and never writes a secret to the error log.
    category: constraint
    applies_to: S2, the link lookup, the error log
    trigger: any use of BR1.1-BR1.4
    logic: The organizer page HTML holds no personal secret; a link is fetched only when one guest is chosen. The lookup answer holds the name and link only, never the match. Errors on these addresses are logged without names, emails or secrets (NFR11). Opening the shown link is the only way the organizer sees that guest's match, as NFR1 allows.
    violation: n/a (design constraint, proved by tests)
    source: [NFR1, NFR2, NFR11, AC6.1.3]

  # Group 2: The hosting computer (US6.2, ADR-004)
  - id: BR2.1
    statement: A request counts as made on the hosting computer only when it arrived on the host-only listener, from the computer's own address, with that listener's own Host, and with no sign of forwarding.
    category: authorization
    applies_to: access.isHostRequest(requestFacts)
    trigger: every request on the host-only listener
    logic: TRUE only IF listener is host AND remoteAddress is 127.0.0.1 or ::1 (also the IPv4-mapped ::ffff:127.0.0.1) AND hostHeader is exactly "127.0.0.1:<port>" or "localhost:<port>", where <port> is the port the host-only listener actually bound (as the main listener's own Host check does), not only the configured SANTA_HOST_PORT, (ignoring case) AND none of Forwarded, Via, X-Forwarded-For, X-Forwarded-Host, X-Forwarded-Proto, X-Real-IP or any header starting "Tailscale-" is present. OTHERWISE FALSE. The main listener never calls it with listener host, so a guest request through Funnel, which only reaches the main listener, can never pass.
    violation: the identical not-found page (404), as for any unknown address
    source: [FR2.5, AC6.2.1, AC6.2.2, ADR-004]
  - id: BR2.2
    statement: On the hosting computer, /organizer shows a short page with "Opened on the hosting computer." and Show organizer link; the full organizer page opens from that link.
    category: policy
    applies_to: GET /organizer on the host-only listener
    trigger: isHostRequest is TRUE and an event exists
    logic: Show a page headed with the event name, the notice "Opened on the hosting computer." and a Show organizer link control that reveals, without needing scripts (a native disclosure), the organizer link (base address, "/o/", the organizer secret) in a read-only field with Copy, the label "Organizer link — keep this private" (as S2) and an "Open the organizer page" link to that same address. Nothing on this page changes data. The answer is not cached and sends no Referer: the server's response step, which today adds Referrer-Policy: no-referrer only for /o/, /p/ and /deleted/ addresses, is extended to /organizer, and a test checks the header. Q1 = A. This departs from the mockup, which showed the notice on top of the full S2 page; the owner chose the short page (Q1) so that every change stays on the main listener.
    violation: none (display rule)
    source: [FR2.5, AC6.2.1, Q1]
  - id: BR2.3
    statement: On the hosting computer with no event yet, /organizer says none is set up and links to the start page.
    category: policy
    applies_to: GET /organizer on the host-only listener
    trigger: isHostRequest is TRUE and no event exists
    logic: Show "No event has been set up yet." (new) and a "Create an event" (new) link to the base address "/". Q2 = A.
    violation: none
    source: [FR2.5, Q2]
  - id: BR2.4
    statement: The host-only listener answers only GET /organizer and the page's style and script files; everything else, and every request failing BR2.1, gets the identical not-found page.
    category: constraint
    applies_to: host-only listener
    trigger: any request on the host-only listener
    logic: IF the path is /site.css or /site.js THEN serve them (they hold no data). IF the request is GET /organizer and BR2.1 is TRUE THEN BR2.2 or BR2.3. OTHERWISE the S7a page with status 404, byte for byte the page the main listener gives for an unknown address. On the main listener, /organizer stays an unknown address (S7a), with or without forwarding headers and from any address.
    violation: not-found (404)
    source: [FR2.5, AC6.2.2, ADR-004]

  # Group 3: Start-up message (ADR-004)
  - id: BR3.1
    statement: At every start the terminal window shows the organizer link when an event exists, or says none is set up and where to create one.
    category: policy
    applies_to: program start-up (main)
    trigger: both listeners are listening
    logic: After the existing "Secret Santa is running at …" line, IF an event exists THEN print "Organizer link (keep this private): <base address>/o/<organizer secret>" and "On this computer you can also open http://127.0.0.1:<SANTA_HOST_PORT>/organizer" (new). OTHERWISE print "No event is set up yet. Create one at <base address>/" (new). These lines go to the terminal (standard output) only, never to the error log file. Nothing is printed again when an event is created later. Q3 = A.
    violation: none
    source: [FR2.5, ADR-004, NFR11, Q3]

  # Group 4: Proof that the guest route cannot reach the host page
  - id: BR4.1
    statement: Automated tests prove that no request on the main listener, which is the only port Funnel forwards to, can open the no-link organizer page.
    category: constraint
    applies_to: test suite (done-check)
    trigger: every run of the verification command
    logic: Tests: (1) GET /organizer on the main listener from 127.0.0.1, with and without each forwarding header, answers the identical S7a; (2) GET /organizer on the host-only listener from 127.0.0.1 with a good Host answers 200; (3) on the host-only listener, a foreign Host ("evil.example:<port>") or any forwarding header answers S7a; (4) start-up refuses equal ports (as built); (5) the by-hand check opens <Funnel address>/organizer on a phone and sees not-found.
    violation: the done-check fails
    source: [AC6.2.2, ADR-004]
```

## Rules summary

| ID | Rule | Source |
|----|------|--------|
| BR1.1 | "Lost a link?" lists every guest as "name (email)", before and after the draw, no matches | FR7.1, AC6.1.2, AC6.1.3 |
| BR1.2 | The link lookup answers name and personal link only with the organizer secret | FR7.1, AC6.1.1 |
| BR1.3 | Dialog with the link, Copy, the warning and Close | FR7.1, AC6.1.1, NFR4 |
| BR1.4 | Without scripts, a page with the same text | FR7.1 |
| BR1.5 | No match on S2, no secret in the log | NFR1, NFR2, NFR11 |
| BR2.1 | Hosting computer = host-only port, own address, own Host, no forwarding | FR2.5, ADR-004 |
| BR2.2 | Short host page with Show organizer link | FR2.5, Q1 |
| BR2.3 | Host page with no event says so and links to create one | FR2.5, Q2 |
| BR2.4 | Host-only port answers nothing else | AC6.2.2, ADR-004 |
| BR3.1 | Start-up prints the organizer link, or that none is set up | ADR-004, Q3 |
| BR4.1 | Tests prove the guest route never reaches the host page | AC6.2.2, ADR-004 |

## New wording (no mockup source)

- "That guest is no longer in the event. Reload the page to see who has joined."
- "Couldn't get the link. Try again."
- "No event has been set up yet." and "Create an event"
- "Organizer link (keep this private): …", "On this computer you can also open …", "No event is set up yet. Create one at …"
