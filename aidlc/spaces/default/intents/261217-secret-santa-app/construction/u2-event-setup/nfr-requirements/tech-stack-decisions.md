# Tech Stack Decisions: U2 Event setup

Inputs: U1's `tech-stack-decisions.md` (TS1-TS8, the whole app's stack), project rule (no new library, framework or tool without the owner's yes) and `construction/u2-event-setup/functional-design/`.

U2 adds nothing to the stack. It uses U1's choices as they are:

| # | Area | U2's use | Requirement IDs |
|---|------|----------|-----------------|
| TS1 | Node.js, plain JavaScript ES modules, no packages | The new blocks' functions and pages | NFR13.1 |
| TS2 | `node:http` with escaped HTML render functions | S2 sections, S8, the delete confirmation and `/deleted/{token}` pages; JSON answers for background saves | NFR3.1, NFR6.1 |
| TS3 | One SQLite file through `node:sqlite`, one immediate-write transaction per change | Every U2 change; after the event is deleted, `VACUUM` then a truncating write-ahead-log checkpoint, so removed rows leave both the database file and its `-wal` file (NFR8.1) | NFR7.2, NFR8.1, NFR10.1 |
| TS5 | `node --test` with built-in coverage | U2's unit and request-level tests | NFR12.1 |
| TS7 | Plain-text error log via `node:fs` | Faults and leftover backup names | NFR11.1, NFR11.2 |
| TS8 | One small script file | Autosave, the C-04 dialogs and the question editor; uses `fetch`, `textContent` and native `<dialog>` | NFR3.1, NFR4 |

Name ordering uses the built-in `Intl.Collator` with a fixed locale-neutral setting that ignores case and accents (sensitivity "base"), run on the server (BR3.1). File removal uses `node:fs`.

## Alternatives rejected

- **A front-end framework or component library for the question editor**: a new tool needing the owner's yes, for one list of up to 20 rows.
- **Ordering names in the database query**: SQLite's built-in comparison does not ignore accents; doing it in code keeps one rule tested in one place.
- **Leaving deleted rows for SQLite to reuse later instead of compacting**: deleted personal data could stay readable in the file (NFR8).
