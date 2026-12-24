# Business Rules: U5 Links and recovery

Inputs: `inception/requirements-analysis/requirements.md` (FR2.5, FR7.1, NFR1, NFR2, NFR3, NFR4, NFR11), `inception/user-stories/stories.md` (US6.1, US6.2), `inception/domain-design/decisions.md` (ADR-004), `inception/contract-design/contract-summary.md` (C1 `GET /organizer`, `GET /o/{organizerSecret}/guests/{guestId}/link`; C2 `personalSecretFor`, `organizerSecret`, `isHostRequest`), `inception/refined-mockups/` (mockups.md S2 "Lost a link?", "<name>'s personal link" dialog, hosting-computer notice; interaction-spec.md C-06), U1's `infrastructure-design/infrastructure-specification.md` (two listeners, the `isHostRequest` rule), the code U1-U4 built, and `functional-design-questions.md` (Q1-Q3; Q4-Q7 after the owner's by-hand check, 2026-12-23). Wording comes from the refined mockups; wording marked "(new)" has no mockup source.

```yaml
rules:
  # Group 1: Re-sharing a guest's personal link (US6.1). Revised 2026-12-23
  # after the owner's by-hand check (Q5 = A): a numbered list with every link
  # shown replaces the picker, the dialog and the no-script page.
  - id: BR1.1
    statement: The organizer page's "Lost a link?" section is a numbered list of every joined guest with their personal link already shown, before and after the draw, and never lists matches.
    category: policy
    applies_to: S2 "Lost a link?"
    trigger: organizer page shown (and each live update, BR5.1)
    logic: IF no Guest exists THEN show "No one has joined yet." and no list. OTHERWISE show, first, the warning "Send each link only to that guest. If you open one yourself, you'll see who they're buying for." (new, Q5 = A), then a numbered list styled like "Questions for guests" (an ol of cards), one row per Guest, the organizer's own entry included, in the order of Who has joined (U2 BR3.1, by name ignoring case and accents), then by email for equal names. Each row shows "name (email)" as its label, a read-only field holding that guest's personal link (base address, "/p/", the live guest secret) labelled "<name>'s personal link", and a Copy button (C-02 as built, saying "Copied" in the row's polite live region). Name, email and link are inserted as plain text. No click is needed to see a link. The section stays the same after the draw (AC4.4.2) and shows no match and no answer.
    violation: none (display rule)
    source: [FR7.1, AC6.1.1, AC6.1.2, AC6.1.3, NFR1, NFR3, NFR4, Q5]
  - id: BR1.2
    statement: The personal links appear only on pages and answers that carry the organizer secret.
    category: authorization
    applies_to: S2 and its live update (BR5.1)
    trigger: any request for S2
    logic: The list is part of S2, so the organizer secret check runs first; without the organizer secret the not-found answer. As built, a GET of S2 has no cross-site check (so the organizer link still opens from chat or mail); the secret is the protection, and the live update (BR5.1) is a same-origin read of the same page. S2 is not cached (no-store) and sends no Referer (as built). The earlier lookup address GET /o/{organizerSecret}/guests/{guestId}/link and the no-script page GET /o/{organizerSecret}/link are removed: they are unknown addresses (S7a) from now on. The `crossSiteGet` route flag, used only by those two routes, is removed with them.
    violation: not-found (404)
    source: [FR7.1, AC6.1.1, NFR2]
  - id: BR1.3
    statement: Copy works on every row with scripts on; without scripts each link can still be selected and copied by hand.
    category: policy
    applies_to: S2 "Lost a link?" rows
    trigger: Copy pressed
    logic: Copy writes that row's link to the clipboard and says "Copied" in the row's polite live region; when the clipboard is not available it selects the field's text so it can be copied by hand (C-02 as built). Without scripts the field is still shown, read-only and selectable; the Copy button is hidden as on S2's other copy fields.
    violation: none (interaction rule)
    source: [FR7.1, AC6.1.1, NFR4]
  - id: BR1.4
    statement: A withdrawn guest drops out of the list at the next update; a copied stale link opens the removed-entry page.
    category: policy
    applies_to: S2 "Lost a link?"
    trigger: a guest withdraws while S2 is open
    logic: The next live update (BR5.1) or reload removes the row. A link copied before that leads to S7b "This entry was removed." as for any withdrawn guest's link (U3, as built). No separate "no longer in the event" message is needed.
    violation: none
    source: [FR7.1, AC6.1.1]
  - id: BR1.5
    statement: Re-sharing never reveals a match on the organizer page and never writes a secret to the error log.
    category: constraint
    applies_to: S2, its live update, the error log
    trigger: any use of BR1.1-BR1.4
    logic: S2 now holds every guest's personal link (a guest secret), on the organizer's own page only, behind the organizer secret, never cached and never sent as a Referer. It never holds a match. Errors on S2 are logged without names, emails or secrets (NFR11). Opening a shown link is the only way the organizer sees that guest's match, as NFR1 allows; the warning above the list says so.
    violation: n/a (design constraint, proved by tests)
    source: [NFR1, NFR2, NFR11, AC6.1.3, Q5]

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
    logic: Show "No event has been set up yet." (new) and a "Create an event" (new) link to this computer's main port, http://127.0.0.1:<bound main port>/, so it works with Funnel off (owner, 2026-12-23, message 7ccfaf90). Q2 = A.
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
    logic: After the existing "Secret Santa is running at …" line, IF an event exists THEN print "Organizer link (keep this private): <base address>/o/<organizer secret>" and "On this computer you can also open http://127.0.0.1:<SANTA_HOST_PORT>/organizer" (new). OTHERWISE print "No event is set up yet. Create one at http://127.0.0.1:<bound main port>/" (new; this computer's address so it works with Funnel off, owner 2026-12-23). These lines go to the terminal (standard output) only, never to the error log file. Nothing is printed again when an event is created later. Q3 = A.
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

  # Group 5: Live organizer page (owner's by-hand check, Q4 = A)
  - id: BR5.1
    statement: While the organizer page is open and visible, it checks for changes every 10 seconds and updates who has joined, the "Lost a link?" list and the draw bar without a reload.
    category: policy
    applies_to: S2 with scripts on
    trigger: every 10 seconds while the tab is visible; at once when the tab becomes visible again
    logic: The page asks the server for S2 again at its own address (BR1.2) and reads three parts from the answer, each marked in the server's HTML with a data-live-part attribute: "who-joined" (the Who has joined section), "lost-link" (the "Lost a link?" section) and "draw-bar" (the draw bar: its status text and the Start the draw control with its dialog). A part changed when its server HTML differs from the server HTML the page last took for it (the page keeps that copy; the live page is not compared, since scripts change it, for example "Copied"). Who has joined and "Lost a link?" are replaced whole by the answer's elements. Their controls keep working because the Copy wiring is run again on each swapped part (refined in NFR design). The draw bar is replaced whole, because its control changes kind (a disabled button below 3 guests, a link with its confirmation dialog at 3 or more), and its handler is attached again to the new bar; it is skipped while its dialog is open or focus is inside it. IF the answer shows the event drawn and this page does not THEN the page reloads, since the draw locks much of S2 (refined in NFR design, 2026-12-23). Focus is kept: IF focus was on a Copy button or link field in a "Lost a link?" row THEN after the swap it moves to the same control in the row for the same guest (rows carry data-guest-id); IF that row is gone THEN to the section heading. The questions editor, gift expectations and take-part choice are never touched. No check runs while the tab is hidden. IF the answer is the not-found page (the event was deleted) THEN the page reloads, as other S2 saves do (U2 BR6.1). IF the check fails for another reason THEN nothing changes and the next check tries again; nothing is shown. The update uses the server's own page, so user-typed text stays plain text (NFR3) and no markup is built from values in the script. Without scripts the page is as built and a reload shows changes.
    violation: none
    source: [FR2.3, FR7.1, AC1.6.1, NFR3, NFR4, Q4]

  # Group 6: Holiday theme (owner's by-hand check, Q6 = A)
  - id: BR6.1
    statement: Every page has festive colors and trim, drawn in the style sheet only.
    category: policy
    applies_to: public/site.css (all pages)
    trigger: any page shown
    logic: Deep red and pine green replace today's accent colors on headings, buttons, links and focus outlines; the page header and each card (page sections, question rows, "Lost a link?" rows, dialogs) get a candy-stripe border (red and white stripes); h1 and section h2 headings get a small snowflake or gift mark before them that screen readers do not read. Drawn with CSS only, with no new image, font or library and no change to the page's CSP. Text and controls keep WCAG 2.1 AA contrast (4.5:1 for text, 3:1 for borders and focus), the focus outline stays visible, and nothing new scrolls sideways at 320 px or is lost at 200% zoom. Respects prefers-reduced-motion (no animation is added).
    violation: none
    source: [NFR4, NFR5, Q6]
```

## Rules summary

| ID | Rule | Source |
|----|------|--------|
| BR1.1 | "Lost a link?" is a numbered list of every guest with their link shown, one warning above, no matches | FR7.1, AC6.1.1-AC6.1.3, Q5 |
| BR1.2 | Links only behind the organizer secret; the lookup and no-script link page are removed | FR7.1, AC6.1.1, NFR2 |
| BR1.3 | Copy on every row; without scripts the link is selectable | FR7.1, AC6.1.1, NFR4 |
| BR1.4 | A withdrawn guest drops out at the next update | FR7.1 |
| BR1.5 | No match on S2, no secret in the log | NFR1, NFR2, NFR11 |
| BR2.1 | Hosting computer = host-only port, own address, own Host, no forwarding | FR2.5, ADR-004 |
| BR2.2 | Short host page with Show organizer link | FR2.5, Q1 |
| BR2.3 | Host page with no event says so and links to create one | FR2.5, Q2 |
| BR2.4 | Host-only port answers nothing else | AC6.2.2, ADR-004 |
| BR3.1 | Start-up prints the organizer link, or that none is set up | ADR-004, Q3 |
| BR4.1 | Tests prove the guest route never reaches the host page | AC6.2.2, ADR-004 |
| BR5.1 | S2 checks every 10 s while visible and updates who joined, the link list and the draw bar | FR2.3, FR7.1, AC1.6.1, Q4 |
| BR6.1 | Festive colors and candy-stripe trim, CSS only, AA contrast | NFR4, NFR5, Q6 |

## New wording (no mockup source)

- "Send each link only to that guest. If you open one yourself, you'll see who they're buying for." (Q5)
- Removed with the picker (2026-12-23): "That guest is no longer in the event. Reload the page to see who has joined." and "Couldn't get the link. Try again."
- "No event has been set up yet." and "Create an event"
- "Organizer link (keep this private): …", "On this computer you can also open …", "No event is set up yet. Create one at …"
