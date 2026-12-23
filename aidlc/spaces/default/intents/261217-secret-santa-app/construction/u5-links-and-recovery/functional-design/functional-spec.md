# Functional Specification: U5 Links and recovery

Inputs: `inception/units-generation/unit-of-work.md` (U5); `entities.md`, `rules.md` and `functional-design-questions.md` (Q1-Q3) in this folder; `inception/user-stories/stories.md` (US6.1, US6.2); `inception/requirements-analysis/requirements.md` (FR2.5, FR7.1, NFR1-NFR4, NFR11); `inception/domain-design/decisions.md` (ADR-004); `inception/contract-design/contract-summary.md` (C1, C2); `inception/refined-mockups/` (S2, C-06); U1's `infrastructure-design/infrastructure-specification.md`.

## Scope

U5 gives the organizer two ways back in when a link is lost:

- **A guest lost their link (US6.1):** the organizer picks the guest on S2 and is shown that guest's personal link to send again.
- **The organizer lost theirs (US6.2):** the hosting computer can open a page that shows the organizer link, and the terminal window shows it at every start.

It also proves, with tests, that a guest coming in through Funnel can never reach the hosting-computer page.

U5 builds no new stored data. Everything it shows already exists in Guest and LinkSecret.

## Workflows

### W1 Re-share a guest's link with scripts on (US6.1; BR1.1, BR1.2, BR1.3, BR1.5)

1. The organizer opens S2. The "Lost a link?" section lists the guests (BR1.1). With no guests it shows "No one has joined yet."
2. The organizer chooses a guest and presses Show their link.
3. The page asks for `GET /o/{organizerSecret}/guests/{guestId}/link`. The server runs the organizer checks and Access gives that guest's live secret (`personalSecretFor`) (BR1.2).
4. On 200, the dialog "<name>'s personal link" opens with the link, Copy, the warning and Close (BR1.3). Focus moves into the dialog.
5. Close or Escape closes it, and focus returns to Show their link.
6. On 404 (the guest withdrew meanwhile), the alert "That guest is no longer in the event. Reload the page to see who has joined." shows. On any other failure, "Couldn't get the link. Try again." shows.

### W2 Re-share with scripts off (US6.1; BR1.4)

1. The picker is a GET form. Sending it opens `/o/{organizerSecret}/link?guest={guestId}`.
2. The server runs the same checks and shows a page with the same heading, link, warning and "Back to the organizer page".
3. If the guest is unknown or withdrawn, the organizer page shows again with the not-in-event text at the top.

### W3 Open the organizer page on the hosting computer (US6.2; BR2.1-BR2.4)

1. The owner opens `http://127.0.0.1:<SANTA_HOST_PORT>/organizer` (or `localhost`) on the hosting computer. The start-up message gives this address (W4).
2. The host-only listener collects RequestFacts and asks `access.isHostRequest` (BR2.1). If the answer is FALSE, the identical S7a page is returned.
3. If an event exists, the short page shows "Opened on the hosting computer." and Show organizer link (BR2.2). Opening that reveals the organizer link with Copy and "Open the organizer page".
4. If no event exists, the page shows "No event has been set up yet." and Create an event (BR2.3).
5. "Open the organizer page" goes to the normal S2 through the organizer link. Every change is made there, never on the host page.

### W4 Start-up message (ADR-004; BR3.1)

1. The program reads its settings, opens the data file and starts both listeners (as built).
2. It prints the existing "Secret Santa is running at …" line.
3. If an event exists, it prints the organizer link and the hosting-computer address. If not, it prints "No event is set up yet. Create one at <base address>/".
4. Nothing is printed again when an event is created later (Q3 = A).

### W5 Guest route proof (AC6.2.2; BR4.1)

The automated tests in BR4.1 run in every done-check. The by-hand check opens `<Funnel address>/organizer` on a phone and expects the not-found page.

## State Transitions

U5 adds no lifecycle state. The same S2 section and lookup work in both Event states.

```mermaid
stateDiagram-v2
    [*] --> NoEvent
    NoEvent --> Open: event created (U1)
    Open --> Drawn: draw (U1, U4)
    Open --> NoEvent: event deleted (U2)
    Drawn --> NoEvent: event deleted (U2)
    note right of NoEvent: host page says none set up (BR2.3); start-up says none (BR3.1)
    note right of Open: picker and lookup work (BR1.1-BR1.4); host page shows organizer link (BR2.2)
    note right of Drawn: picker and lookup still work, no matches listed (AC6.1.3)
```

Text fallback:
- **NoEvent:** the host page and the start-up message say no event is set up.
- **Open and Drawn:** the picker, the lookup, the host page and the start-up link all work.
- **Delete:** deleting the event returns to NoEvent, and every old link is not-found (as built by U2).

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
| Re-sharing a guest's link | BR1.1-BR1.5 | Picker list, lookup, dialog, no-script page, secrecy |
| Hosting computer | BR2.1-BR2.4 | Who counts as the host, the short page, the no-event page, what the host port answers |
| Start-up message | BR3.1 | What the terminal shows at every start |
| Proof | BR4.1 | Tests that the guest route never passes the host check |

## Edge Cases

| Case | Behaviour | Rule |
|------|-----------|------|
| Two guests named Alex | Their emails tell them apart in the picker | BR1.1 (AC6.1.2) |
| The chosen guest withdrew after the page loaded | 404, and the alert says they are no longer in the event | BR1.2, BR1.3 |
| A guest withdrew and joined again | Their new live secret is shown; the old one stays removed | BR1.2 |
| Lookup with a guest's personal secret in place of the organizer secret | Not-found | BR1.2 |
| Lookup sent cross-site | Refused like every /o/ address | BR1.2 |
| After the draw | The picker and lookup work; no matches are listed | BR1.1 (AC6.1.3) |
| Organizer's own entry | Listed like any guest; opening it shows their own match | BR1.1 |
| /organizer through Funnel | Main listener, so S7a | BR2.4, BR4.1 |
| A web page on the owner's browser points its own name at 127.0.0.1 | Its Host is wrong, so S7a | BR2.1 |
| A forwarding header on the host port | S7a | BR2.1 |
| Any other path, or POST, on the host port | S7a | BR2.4 |
| The event was deleted while the host page was open | Reloading shows the no-event page | BR2.3 |
| Names or emails with HTML in them | Shown as plain text in the picker, the dialog and the page | BR1.3 (NFR3) |

## Additions to C1 (web addresses)

- `GET /o/{organizerSecret}/guests/{guestId}/link`: already in C1. It answers 200 JSON `{ name, link }` or 404.
- `GET /o/{organizerSecret}/link?guest={guestId}` (new): the no-script page from BR1.4. It answers 200 HTML, or 404 with the organizer page.
- `GET /organizer`: already in C1, on the host-only listener only. It answers 200 (BR2.2 or BR2.3) or the S7a page (404).

## Stories

From `inception/user-stories/stories.md`:
- **US6.1:** W1, W2 (AC6.1.1-AC6.1.3).
- **US6.2:** W3, W4, W5 (AC6.2.1, AC6.2.2).

## Additions to C2 (block functions)

These Access functions are named in C2 but are not built yet. U5 adds them, each with its own tests:

- `personalSecretFor(guestId)`: the Guest's live guest secret, or none when the Guest is unknown or withdrawn (BR1.2).
- `organizerSecret()`: the one organizer secret, or none with no event (BR2.2, BR3.1).
- `isHostRequest(requestFacts)`: BR2.1.

C2 gave `requestFacts` as `{ remoteAddress, localAddress, forwardingHeadersPresent }`. U1's infrastructure design already replaced `localAddress` with the listener and the Host header. U5 uses `{ listener, remoteAddress, hostHeader, headerNames, boundPort }` (entities.md RequestFacts); whether forwarding headers are present is worked out inside `isHostRequest` from `headerNames`. This amends C2; nothing else calls the function.

## Departures from the mockups

- **Hosting-computer page:** S2 showed "Opened on the hosting computer. [Show organizer link]" as a notice on top of the full organizer page. The owner chose a short page with only the notice and the organizer link (Q1 = A). This keeps every change on the main listener, where the cross-site and Host checks already apply (BR2.2).
