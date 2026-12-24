# Logical Components: U5 Links and recovery

Inputs: the other files in this folder, `construction/u5-links-and-recovery/functional-design/functional-spec.md` and the code as built. Revised 2026-12-23 after the owner's by-hand check (Q4-Q6).

| Component | File | Change in U5 | Requirement IDs |
|-----------|------|--------------|-----------------|
| Host check (pure) | `src/logic/host-check.js` | As built: `isHostRequest(facts)`, `FORWARDING_HEADERS` | NFR2.3, NFR12.2 |
| Start-up lines (pure) | `src/logic/startup.js` | `startupLines({ baseUrl, mainPort, hostPort, organizerSecret })`; no-event line names this computer's main port | NFR11.2, NFR12.2 |
| Guest order (pure) | `src/logic/names.js` | As built: `orderForPicker`, now ordering the link list | NFR6.2, NFR12.2 |
| Access block | `src/blocks/access.js` | New `liveGuestSecrets()` (one read, guestId → secret); `personalSecretFor`, `organizerSecret`, `isHostRequest` as built | NFR1.2, NFR2.1, NFR6.2 |
| Guests block | `src/blocks/guests.js` | No change: `listGuests()` | NFR6.2 |
| Organizer page | `src/pages/organizer.js` | "Lost a link?" becomes the warning and the numbered `guest-link-list` with a `copyLink` per row; the picker form and the guest-link dialog are removed; `data-live-part` on Who has joined, "Lost a link?" and the draw bar; `data-draw-state` on the draw bar; `tabindex="-1"` on the "Lost a link?" heading | NFR1.1, NFR1.2, NFR3.1, NFR4.1 |
| Link page | `src/pages/guest-link.js` | **Deleted** | NFR2.2 |
| Host page | `src/pages/host-organizer.js` | Create an event links to `createUrl` (this computer's main port) | NFR7.1 |
| Routes | `src/pages/routes.js` | The two lookup routes and `crossSiteGet` removed; S2's handler builds `linkRows`; `createHostPage` takes `localUrl` | NFR2.1, NFR2.2, NFR10.1 |
| Server shell | `src/server.js` | `organizerRoute` back to the GET-exempt cross-site rule; `main()` passes the bound main port to `startupLines` | NFR2.2, NFR11.2 |
| Page script | `public/site.js` | `wireGuestLink` removed; `wireLiveUpdate` and pure `planLiveUpdate` added; `wireCopyButtons(root, clipboard)` factored out of `start()` and run on each swapped part; `wireDraw` callable on a new bar | NFR4.1, NFR3.1, NFR6.2, NFR9.1, NFR12.2 |
| Styles | `public/site.css` | `.lost-link-row` removed; `.guest-link-list` and `.lost-link-warning` added; the holiday theme | NFR4.1, NFR4.2, NFR5.1 |
| Start script | `start-santa.example.ps1` | As built | NFR11.2 |
| Tests | `test/u5/` | Lookup and link-page tests replaced by link-list, live-update, theme and contrast tests; host-page and start-up tests as changed | NFR12.1, NFR6.1, NFR10.1, NFR10.2, NFR11.3 |

No new package, process or stored field (NFR13.1, NFR8.1).
