# Functional Specification: U5 Links and recovery

Inputs: `inception/units-generation/unit-of-work.md` (U5); `entities.md`, `rules.md` and `functional-design-questions.md` (Q1-Q3, and Q4-Q7 from the owner's by-hand check) in this folder; `inception/user-stories/stories.md` (US1.6, US6.1, US6.2); `inception/requirements-analysis/requirements.md` (FR2.3, FR2.5, FR7.1, NFR1-NFR5, NFR11); `inception/domain-design/decisions.md` (ADR-004); `inception/contract-design/contract-summary.md` (C1, C2); `inception/refined-mockups/` (S2, C-02, C-06); U1's `infrastructure-design/infrastructure-specification.md`.

## Scope

U5 gives the organizer two ways back in when a link is lost:

- **A guest lost their link (US6.1):** S2's "Lost a link?" section is a numbered list of the guests with each personal link already shown and a Copy button.
- **The organizer lost theirs (US6.2):** the hosting computer can open a page that shows the organizer link, and the terminal window shows it at every start.

It also proves, with tests, that a guest coming in through Funnel can never reach the hosting-computer page.

**Revised 2026-12-23 after the owner's by-hand check (Q4-Q7).** The picker, its dialog, its lookup address and its no-script page are replaced by the numbered list (Q5). S2 also updates itself every 10 seconds while it is open (Q4), and every page gets a holiday theme (Q6). The two create-an-event addresses now point at this computer (owner, message 7ccfaf90).

U5 builds no new stored data. Everything it shows already exists in Guest and LinkSecret.

## Workflows

### W1 Re-share a guest's link (US6.1; BR1.1-BR1.5)

1. The organizer opens S2. With no guests, "Lost a link?" shows "No one has joined yet."
2. Otherwise it shows the warning "Send each link only to that guest. If you open one yourself, you'll see who they're buying for.", then a numbered list styled like "Questions for guests". Each row shows "name (email)", the guest's personal link in a read-only field, and Copy (BR1.1).
3. The organizer presses Copy on a row. The link is copied and "Copied" is said in that row's live region. If the clipboard is not available, the field's text is selected for copying by hand (BR1.3).
4. Without scripts, the field is shown and selectable, and the Copy button is hidden (BR1.3).

### W2 Live organizer page (US1.6, US6.1; BR5.1)

1. While S2 is open and its tab is visible, the page asks for S2 again every 10 seconds, at its own address.
2. From the answer it reads three parts, each marked `data-live-part` in the server's HTML: `who-joined`, `lost-link` and `draw-bar`. A part changed when its server HTML differs from the copy the page last took.
3. Who has joined and "Lost a link?" are replaced whole. Copy keeps working because the Copy wiring runs again on each swapped part. The draw bar is replaced whole and its handler attached again, except while its dialog is open or focused; if the answer shows the event drawn, the page reloads. Focus on a row's Copy or link field moves to the same control in that guest's new row (`data-guest-id`), or to the section heading if the row is gone.
4. While the tab is hidden it does not check. When the tab is shown again, it checks at once.
5. If the answer is not-found (the event was deleted), the page reloads. Any other failure changes nothing, and the next check tries again.

### W3 Open the organizer page on the hosting computer (US6.2; BR2.1-BR2.4)

1. The owner opens `http://127.0.0.1:<SANTA_HOST_PORT>/organizer` (or `localhost`) on the hosting computer. The start-up message gives this address (W4).
2. The host-only listener collects RequestFacts and asks `access.isHostRequest` (BR2.1). If the answer is FALSE, the identical S7a page is returned.
3. If an event exists, the short page shows "Opened on the hosting computer." and Show organizer link (BR2.2). Opening that reveals the organizer link with Copy and "Open the organizer page".
4. If no event exists, the page shows "No event has been set up yet." and Create an event, linking to `http://127.0.0.1:<main port>/` (BR2.3).
5. "Open the organizer page" goes to the normal S2 through the organizer link. Every change is made there, never on the host page.

### W4 Start-up message (ADR-004; BR3.1)

1. The program reads its settings, opens the data file and starts both listeners (as built).
2. It prints the existing "Secret Santa is running at …" line.
3. If an event exists, it prints the organizer link and the hosting-computer address. If not, it prints "No event is set up yet. Create one at http://127.0.0.1:<main port>/".
4. Nothing is printed again when an event is created later (Q3 = A).

### W5 Guest route proof (AC6.2.2; BR4.1)

The automated tests in BR4.1 run in every done-check. The by-hand check opens `<Funnel address>/organizer` on a phone and expects the not-found page.

### W6 Holiday theme (BR6.1)

Every page uses the style sheet's festive colors and trim: deep red and pine green accents, candy-stripe borders on the header and cards, and a small snowflake or gift mark before headings that screen readers skip. It is drawn in CSS only and keeps AA contrast, visible focus, 320 px and 200% zoom.

## State Transitions

U5 adds no lifecycle state. The same S2 section and live update work in both Event states.

```mermaid
stateDiagram-v2
    [*] --> NoEvent
    NoEvent --> Open: event created (U1)
    Open --> Drawn: draw (U1, U4)
    Open --> NoEvent: event deleted (U2)
    Drawn --> NoEvent: event deleted (U2)
    note right of NoEvent: host page says none set up (BR2.3); start-up says none (BR3.1)
    note right of Open: link list and live update (BR1.1, BR5.1); host page shows organizer link (BR2.2)
    note right of Drawn: link list still shown, no matches (AC6.1.3); live update shows the drawn bar
```

Text fallback:
- **NoEvent:** the host page and the start-up message say no event is set up.
- **Open and Drawn:** the link list, the live update, the host page and the start-up link all work.
- **Delete:** deleting the event returns to NoEvent; an open S2 reloads into not-found at its next check, and every old link is not-found (as built by U2).

## Entity-Relationship View (derived from entities.md)

```mermaid
erDiagram
    GUEST ||--o| LINK_SECRET : "has live guest secret"
    EVENT ||--|| LINK_SECRET : "has organizer secret"
    EVENT ||--o{ GUEST : "has"
```

Text fallback:
- A Guest has zero or one live guest secret.
- The Event has exactly one organizer secret and any number of Guests.
- RequestFacts is not stored, so it is not in the diagram.

## Rules Summary (derived from rules.md)

| Group | Rules | What they settle |
|-------|-------|------------------|
| Re-sharing a guest's link | BR1.1-BR1.5 | Numbered link list, who may see it, Copy, withdrawn guests, secrecy |
| Hosting computer | BR2.1-BR2.4 | Who counts as the host, the short page, the no-event page, what the host port answers |
| Start-up message | BR3.1 | What the terminal shows at every start |
| Proof | BR4.1 | Tests that the guest route never passes the host check |
| Live organizer page | BR5.1 | The 10-second update of three S2 parts |
| Holiday theme | BR6.1 | Festive colors and trim, CSS only |

## Edge Cases

| Case | Behaviour | Rule |
|------|-----------|------|
| Two guests named Alex | Their emails tell them apart in the list | BR1.1 (AC6.1.2) |
| A guest withdraws while S2 is open | Their row goes at the next check; a stale copied link opens S7b | BR1.4, BR5.1 |
| A guest withdrew and joined again | Their new live secret is shown; the old one stays removed | BR1.1 |
| After the draw | The list is still shown; no matches are listed | BR1.1 (AC6.1.3) |
| Organizer's own entry | Listed like any guest; opening it shows their own match | BR1.1 |
| Someone looks at the organizer's screen | They can see the links; the warning above the list and the organizer secret are the protection, as NFR1 allows | BR1.5 |
| The organizer is pressing Copy when a check returns | The list is updated and focus stays on that guest's Copy | BR5.1 |
| A Copy button that arrived in an update | Works: the swapped part's Copy buttons are wired | BR5.1 |
| Start the draw after an update enabled it | The new bar's link opens its dialog: its handler was attached again | BR5.1 |
| The draw was started in another tab | The next check sees the drawn bar and the page reloads | BR5.1 |
| The organizer is editing questions or gift expectations | Those sections are never replaced | BR5.1 |
| The tab is in the background | No checks; one check when it comes back | BR5.1 |
| The event is deleted in another tab | The next check gets not-found and the page reloads | BR5.1 |
| The app is stopped while S2 is open | Checks fail quietly; the page keeps what it shows | BR5.1 |
| The old lookup addresses | Unknown addresses, S7a | BR1.2 |
| /organizer through Funnel | Main listener, so S7a | BR2.4, BR4.1 |
| A web page on the owner's browser points its own name at 127.0.0.1 | Its Host is wrong, so S7a | BR2.1 |
| A forwarding header on the host port | S7a | BR2.1 |
| Any other path, or POST, on the host port | S7a | BR2.4 |
| The event was deleted while the host page was open | Reloading shows the no-event page | BR2.3 |
| Names or emails with HTML in them | Shown as plain text in the list, and in the live update | BR1.1, BR5.1 (NFR3) |
| A user who prefers reduced motion | No animation is added by the theme | BR6.1 |

## Changes to C1 (web addresses)

- `GET /o/{organizerSecret}` (S2): as built (secret check, no cross-site check on GET), now also read by the page itself every 10 seconds (BR5.1).
- `GET /o/{organizerSecret}/guests/{guestId}/link`: **removed** (was in C1; the list replaces it, BR1.2). It is now an unknown address.
- `GET /o/{organizerSecret}/link?guest={guestId}`: **removed** (the no-script page U5 first added). The `crossSiteGet` route flag goes with these two routes.
- `GET /organizer`: already in C1, on the host-only listener only. It answers 200 (BR2.2 or BR2.3) or the S7a page (404).

## Stories

From `inception/user-stories/stories.md`:
- **US6.1:** W1, W2 (AC6.1.1-AC6.1.3).
- **US6.2:** W3, W4, W5 (AC6.2.1, AC6.2.2).
- **US1.6:** W2 keeps "Who has joined" current (AC1.6.1); its content is as U2 built it.
- **Theme:** W6, from the owner's Q6, applies to every story's pages.

## Additions to C2 (block functions)

These Access functions are named in C2. U5 adds them, each with its own tests:

- `personalSecretFor(guestId)`: the Guest's live guest secret, or none when the Guest is unknown or withdrawn (BR1.1).
- `organizerSecret()`: the one organizer secret, or none with no event (BR2.2, BR3.1).
- `isHostRequest(requestFacts)`: BR2.1.

C2 gave `requestFacts` as `{ remoteAddress, localAddress, forwardingHeadersPresent }`. U1's infrastructure design already replaced `localAddress` with the listener and the Host header. U5 uses `{ listener, remoteAddress, hostHeader, headerNames, boundPort }` (entities.md RequestFacts); whether forwarding headers are present is worked out inside `isHostRequest` from `headerNames`. This amends C2; nothing else calls the function.

## Departures from the mockups

- **Hosting-computer page:** S2 showed "Opened on the hosting computer. [Show organizer link]" as a notice on top of the full organizer page. The owner chose a short page with only the notice and the organizer link (Q1 = A). This keeps every change on the main listener, where the cross-site and Host checks already apply (BR2.2).
- **"Lost a link?" (owner's by-hand check, Q5 = A):** the mockup's picker and "<name>'s personal link" dialog (C-06) are replaced by a numbered list with every link shown and one warning above. The owner found the drop-down out of keeping with "Questions for guests".
- **Live S2 (Q4 = A):** the mockups showed S2 as a static page; it now updates who joined, the link list and the draw bar every 10 seconds.
- **Holiday theme (Q6 = A):** colors and borders differ from the refined mockups' palette; layout and wording are unchanged.
