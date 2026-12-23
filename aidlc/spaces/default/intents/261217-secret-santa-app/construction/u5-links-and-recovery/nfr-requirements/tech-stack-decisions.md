# Tech Stack Decisions: U5 Links and recovery

Inputs: the whole app's stack as U1 chose it, U1's infrastructure design (two listeners on `127.0.0.1`), the project rule (no new library, framework or tool without the owner's yes) and `construction/u5-links-and-recovery/functional-design/`.

U5 adds nothing to the stack. It uses the choices already in place:

| Area | U5's use | Requirement IDs |
|------|----------|-----------------|
| Node.js, plain JavaScript ES modules, no packages | Access's new functions and the pure host check | NFR12.2, NFR13.1 |
| `node:http` with two listeners (main and host-only), escaped HTML render functions, U2's `organizerRoute` guard | The picker, the lookups, the no-script page, the host page | NFR2.1-NFR2.6, NFR3.1 |
| One SQLite file through `node:sqlite` | Reads only | NFR7.2 |
| `node --test` with built-in coverage | U5's unit, request, script and start-up tests | NFR12.1 |
| The one page script, a native `<dialog>` and U2's `wireDialog`, the C-02 Copy button | The personal-link dialog | NFR4.1 |
| A native `<details>` disclosure | Show organizer link on the host page, with no script | NFR4.1, NFR7.1 |

## Alternatives rejected

- **Telling the host apart by remote address alone**: Funnel delivers guests' requests from `127.0.0.1` too, so only the port (with the Host and forwarding-header checks) can tell them apart (ADR-004, U1 infrastructure design).
- **Putting every personal link in S2's HTML and showing it on demand**: simpler, but every organizer page load would carry all the secrets; a lookup per guest keeps them out (NFR1.2).
- **A full organizer page on the host port**: the owner chose the short page (Q1 = A). A full page would need the background saves and the cross-site check to work from a second address.
