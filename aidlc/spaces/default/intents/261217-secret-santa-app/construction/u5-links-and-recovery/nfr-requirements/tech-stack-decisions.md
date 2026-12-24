# Tech Stack Decisions: U5 Links and recovery

Inputs: the whole app's stack as U1 chose it, U1's infrastructure design (two listeners on `127.0.0.1`), the project rule (no new library, framework or tool without the owner's yes) and `construction/u5-links-and-recovery/functional-design/`.

U5 adds nothing to the stack. It uses the choices already in place:

| Area | U5's use | Requirement IDs |
|------|----------|-----------------|
| Node.js, plain JavaScript ES modules, no packages | Access's new functions and the pure host check | NFR12.2, NFR13.1 |
| `node:http` with two listeners (main and host-only), escaped HTML render functions, U2's `organizerRoute` guard | The link list on S2, the host page | NFR2.1-NFR2.6, NFR3.1 |
| One SQLite file through `node:sqlite` | Reads only | NFR7.2 |
| `node --test` with built-in coverage | U5's unit, request, script and start-up tests | NFR12.1 |
| The one page script with the C-02 Copy button (one listener on the main element), `setInterval`-style timing, `document.visibilityState`, `fetch` and the built-in `DOMParser` | Copy on each row; the 10-second live update | NFR4.1, NFR6.2, NFR12.2 |
| `public/site.css` only | The holiday theme | NFR4.2, NFR5.1 |
| A native `<details>` disclosure | Show organizer link on the host page, with no script | NFR4.1, NFR7.1 |

## Alternatives rejected

- **Telling the host apart by remote address alone**: Funnel delivers guests' requests from `127.0.0.1` too, so only the port (with the Host and forwarding-header checks) can tell them apart (ADR-004, U1 infrastructure design).
- **The picker with a lookup per guest** (U5's first build): kept the secrets out of S2's HTML, but the owner found the drop-down out of keeping with the page and asked for every link shown (Q5 = A). The secrets in S2 are protected by the organizer secret, no-store and no-referrer (NFR1.2, NFR2.6).
- **Server push (Server-Sent Events or WebSockets) for the live list**: instant, but a long-lived connection per tab and more server code; 10-second checks are enough for a party sign-up (Q4 = A).
- **A JSON endpoint for the live list, rendered by the script**: would mean building rows in the page script from user text; reading S2 itself keeps one escaped rendering path (NFR3.1).
- **Images or a web font for the theme**: would need new files, or a CSP change for outside sources; CSS gradients and characters are enough (NFR4.2).
- **A full organizer page on the host port**: the owner chose the short page (Q1 = A). A full page would need the background saves and the cross-site check to work from a second address.
