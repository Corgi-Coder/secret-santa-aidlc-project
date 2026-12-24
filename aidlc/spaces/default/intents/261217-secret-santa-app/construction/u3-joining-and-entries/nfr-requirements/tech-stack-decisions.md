# Tech Stack Decisions: U3 Joining and entries

Inputs: the whole app's stack as U1 chose it (Node.js built-ins, plain JavaScript ES modules, one SQLite file, `node --test`), project rule (no new library, framework or tool without the owner's yes) and `construction/u3-joining-and-entries/functional-design/`.

U3 adds nothing to the stack. It uses the choices already in place:

| Area | U3's use | Requirement IDs |
|------|----------|-----------------|
| Node.js, plain JavaScript ES modules, no packages | The guests block's new functions and the new pages | NFR13.1 |
| `node:http` with escaped HTML render functions | S3 states, S5, the withdraw confirmation page, S7b; JSON answers for field saves | NFR3.1, NFR6.1 |
| One SQLite file through `node:sqlite`, one immediate-write transaction per change, `secure_delete` on | Joins, saves and withdrawals; the write lock taken before reading keeps simultaneous requests in order | NFR7.2, NFR8.1, NFR10.1 |
| `node --test` with built-in coverage | U3's unit and request-level tests | NFR12.1 |
| Plain-text error log via `node:fs` | Unexpected faults only | NFR11.1, NFR11.2 |
| The one small page script | S5 autosave and the C-04 withdraw dialog, reusing the save and dialog helpers U2 added; `fetch`, `textContent` and native `<dialog>` | NFR3.1, NFR4.1 |

## Alternatives rejected

- **A client-side form library for S5**: a new tool needing the owner's yes, for five-or-so fields that the existing save helper already handles.
- **An all-or-nothing "Save changes"**: the owner chose per-field saving (Q2), which also matches what autosave does.
- **A separate lock or queue for the 20-person limit**: the store's write lock, taken at the start of each transaction, already orders simultaneous joins.
