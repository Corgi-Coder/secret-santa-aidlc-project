# Reliability Requirements: U1 Walking skeleton

Inputs: `inception/requirements-analysis/requirements.md` (NFR7, NFR12, NFR13), team practices (Deployment: release, backup, health check, rollback), `tech-stack-decisions.md`.

## Availability

The app is available whenever the owner's computer and the app are running, from the first join until the party (NFR7). There is no uptime percentage: the owner starts it, and the team's health check after every start is opening the event page from a device that is not the host computer.

| ID | Requirement | Measure |
|----|-------------|---------|
| NFR7.1 | Every accepted change is in the SQLite file before the response is sent (write-ahead log with full sync) | Test: write, stop the app, start it, read the same data |
| NFR7.2 | A change interrupted mid-way leaves the old state or the new one, never a mix (one transaction per request, rolled back on any fault) | Test: a fault injected after the first write of a join leaves no guest, answer or secret |
| NFR7.3 | Settings come from environment variables: `SANTA_BASE_URL` (required, BR2.4), `SANTA_DB_PATH`, `SANTA_LOG_PATH`, `SANTA_PORT` and `SANTA_HOST` (default `127.0.0.1`, so the app is reachable only from the host computer unless the owner sets another address explicitly, as the guest route from Infrastructure Design will require); the app refuses to start, with a message naming the setting, when one is missing or wrong | Tests on start-up |
| NFR7.4 | A failed start (database file cannot be opened, port in use) stops with a plain message and exit code 1, not a half-started app | Test |
| NFR7.5 | Guests reach the app from their own devices through the guest route (chosen in Infrastructure Design) | The skeleton's by-hand phone check |
| NFR12.1 | The full suite (`node --test` with coverage) passes with at least 80% line coverage of the app's own source, with test files excluded from the count, before every merge into `master`, as part of the done-check | The test command fails below the floor |
| NFR12.2 | The draw logic is a pure function with its random source passed in; pure logic lives apart from the request and page code | Tests run it with a fixed source; code layout |
| NFR12.3 | Request-level tests start the app with a temporary database file and port, so they need no manual setup | Test setup |
| NFR13.1 | Everything used is free: Node.js, SQLite (built in) and the guest route chosen later | Infrastructure Design confirms the route |

## Backup and recovery

The team backs up the event data before each restart. NFR7.6: a backup must contain every accepted change, including any still held in SQLite's write-ahead log (a bare copy of the main file is not enough), and old backups must be removable when the event is deleted (NFR8). The method is designed in NFR Design. Rollback follows the team practice: stop, check out the previous tag, restore the matching backup if needed, start, health check.
