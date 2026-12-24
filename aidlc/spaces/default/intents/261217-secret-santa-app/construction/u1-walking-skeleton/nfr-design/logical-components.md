# Logical Components: U1 Walking skeleton

Inputs: `inception/domain-design/components.md` (five building blocks), `construction/u1-walking-skeleton/nfr-requirements/` (all), `functional-design/functional-spec.md`, `nfr-design-questions.md` (Q1-Q3). One Node.js process on the owner's computer; one SQLite file; one log file; one backups folder.

## Inventory

| Component | Kind | Holds | Depends on | Failure domain and blast radius |
|-----------|------|-------|------------|---------------------------------|
| Server shell | Process entry | Settings module (shared with the backup command), listening socket with connection timeouts, request routing, fixed static-file map, security headers, cross-site post check, body-size limit, error handler | Pages, Store, Log | The whole app; a crash stops every page until the owner restarts it (Q3) |
| Pages | Request handlers and render functions | S1-S7a, escaping helper, Post/Redirect/Get | Event, Guests, Draw, Access, Store (transactions) | One request; a fault rolls back that request's transaction |
| Event, Guests, Draw, Access | Building blocks | Their rules and their own tables | Store | One request |
| Pure logic | Plain functions | `computeMatches`, field validation, secret formatting | Random source passed in | None: no input/output |
| Store | Data access | One SQLite connection, `inTransaction(fn)` with immediate lock, schema creation | SQLite file | All data; protected by write-ahead log, full sync and backups |
| Random source | Adapter | Secure random bytes; tests pass a fixed source | Operating system | Start-up fails if unavailable |
| Log | Adapter | Error-line writer with redaction | Log file | Logging failure is written to the terminal and never stops a response |
| Backup command | Separate small program | Consistent copy of the database to `backups/` | SQLite file, backups folder | Runs on its own; a failure leaves the database untouched |

## Isolation and shared resources

- The SQLite file is the only shared resource; every writer goes through `Store.inTransaction`, so isolation is by the database lock (scalability-design.md).
- Pure logic has no access to the store, the network or the clock beyond what is passed in (NFR12.2).
- The backup command and the app open the same file; SQLite's online backup keeps both safe (reliability-design.md).

## Layout (for Code Generation)

```
src/server.js        server shell and start-up
src/settings.js      environment settings, shared with backup.js
data/                database, error log, backups (git-ignored)
src/pages/           one file per screen plus render.js (escaping helper)
src/blocks/          event.js, guests.js, draw.js, access.js
src/logic/           matches.js, validate.js
src/store.js         connection, schema, inTransaction
src/backup.js        backup command
public/              site.css, site.js
test/                unit and request tests
```
