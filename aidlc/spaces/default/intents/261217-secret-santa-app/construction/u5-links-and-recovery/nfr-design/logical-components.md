# Logical Components: U5 Links and recovery

Inputs: the other files in this folder, `construction/u5-links-and-recovery/functional-design/functional-spec.md` and the code as built.

| Component | File | Change in U5 | Requirement IDs |
|-----------|------|--------------|-----------------|
| Host check (pure) | `src/logic/host-check.js` (new) | `isHostRequest(facts)`, `FORWARDING_HEADERS` | NFR2.3, NFR12.2 |
| Start-up lines (pure) | `src/logic/startup.js` (new) | `startupLines({ baseUrl, hostPort, organizerSecret })` | NFR11.2, NFR12.2 |
| Picker order (pure) | `src/logic/names.js` | `orderForPicker(rows, collator)`: name, then email, then join time | NFR6.2, NFR12.2 |
| Access block | `src/blocks/access.js` | `personalSecretFor(guestId)`, `organizerSecret()`, `isHostRequest(facts)` (delegates to host-check) | NFR1.2, NFR2.1, NFR2.3 |
| Guests block | `src/blocks/guests.js` | No change: `getGuest(guestId)` and `listGuests()` already exist; the picker uses `listGuests()` rows | NFR6.2 |
| Organizer page | `src/pages/organizer.js` | "Lost a link?" section (GET form, select, button, alert region) and the hidden guest-link `<dialog>` | NFR1.1, NFR1.2, NFR3.1, NFR4.1 |
| Link page | `src/pages/guest-link.js` (new) | No-script "<name>'s personal link" page | NFR4.1, NFR3.1 |
| Host page | `src/pages/host-organizer.js` (new) | Short page with `<details>` Show organizer link, and the no-event page | NFR4.1, NFR7.1 |
| Routes | `src/pages/routes.js` | `GET /o/:secret/guests/:guestId/link` (JSON) and `GET /o/:secret/link` (page), both `organizer: true, crossSiteGet: true`; synchronous handlers | NFR2.1, NFR2.2, NFR9.1, NFR10.1, NFR10.2 |
| Server shell | `src/server.js` | `organizerRoute` honours `crossSiteGet`; `respondHost` replaces the host-listener stub; `carriesSecret` matches `/organizer`; `createApp` returns `organizerSecret()`; `main()` prints `startupLines` | NFR2.2-NFR2.6, NFR7.1, NFR11.2 |
| Page script | `public/site.js` | `wireGuestLink`: fetch, fill and open the dialog, error alert; falls back to the form | NFR4.1, NFR3.1 |
| Styles | `public/site.css` | `.lost-link-row` stacking below 768 px | NFR5.1 |
| Start script | `start-santa.example.ps1` | Comment: do not redirect output | NFR11.2 |
| Tests | `test/u5/` (new) | Unit, request, script, start-up, fault, timing and race tests | NFR12.1, NFR6.1, NFR10.1, NFR10.2, NFR11.3 |

No new package, process or stored field (NFR13.1, NFR8.1).
