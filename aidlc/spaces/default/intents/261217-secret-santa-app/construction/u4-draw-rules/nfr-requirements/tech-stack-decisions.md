# Tech Stack Decisions: U4 Draw rules

Inputs: the whole app's stack as U1 chose it, the project rule (no new library, framework or tool without the owner's yes) and `construction/u4-draw-rules/functional-design/`.

U4 adds nothing to the stack. It uses the choices already in place:

| Area | U4's use | Requirement IDs |
|------|----------|-----------------|
| Node.js, plain JavaScript ES modules, no packages | The draw block's new minimum, the bar logic and the confirmation page | NFR13.1 |
| `node:http` with escaped HTML render functions, U2's `organizerRoute` guard | The draw bar, the confirmation page and the draw post | NFR2.1-NFR2.3, NFR3.1 |
| One SQLite file through `node:sqlite`, one immediate-write transaction per change | The draw, already one transaction with the lock (as built) | NFR7.2, NFR10.1-NFR10.3 |
| `node --test` with built-in coverage | U4's unit, request and script tests | NFR12.1 |
| The one page script, native `<dialog>` and U2's `wireDialog` | The "Start the draw?" dialog | NFR4.1 |
| Plain CSS media queries (`min-height`, `max-width`) | The draw bar's fixed and static layouts | NFR5.1 |

## Alternatives rejected

- **A lock file or in-memory flag to stop a double draw**: the store's write lock and the drawn status, checked inside the same transaction, already make the second draw see drawn; a second mechanism could disagree with the store after a restart.
- **Detecting zoom in script**: CSS media queries on window height cover 200% zoom without code (rules.md BR4.1).
