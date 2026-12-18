# Delivery Pipeline: U1 Walking skeleton (whole app)

Inputs: team practices (Way of Working, Testing Posture, Deployment), `nfr-requirements/tech-stack-decisions.md`, `nfr-design/reliability-design.md`, `infrastructure-specification.md`. The CI pipeline stage was removed from the plan; this is the local pipeline the owner runs by hand. No CI service and no secrets in any pipeline.

## Stages and gates

| # | Stage | Command or action | Gate |
|---|-------|-------------------|------|
| 1 | Branch | Short-lived branch from an up-to-date `master` | — |
| 2 | Build | None: plain JavaScript, no build step | — |
| 3 | Test | `node --test --experimental-test-coverage --test-coverage-lines=80` with test files excluded (flags confirmed in Code Generation) | Every test passes and line coverage of `src/` is at least 80% |
| 4 | By-hand checks | Start the branch's code with a throw-away database (`SANTA_DB_PATH=data/check.db`) and Funnel on; keyboard pass, 200% zoom, a phone at 320 px through the Funnel address, `/organizer` through Funnel shows not-found; then stop it and delete `data/check.db*` | All pass (done-check) |
| 5 | Merge | `git merge --no-ff <branch>` into `master`, then push `master` to the private GitHub repository | Stages 3-4 passed; `.gitignore` keeps `data/` out |
| 6 | Back up | Stop nothing; run `node src/backup.js` | Prints the backup file name |
| 7 | Tag | `git tag release-YYYYMMDD-HHMM` on the `master` commit about to run | — |
| 8 | Restart | Stop the running app (Ctrl+C), `git checkout master`, run `start-santa.ps1` (a small git-ignored script in the project root that sets the settings and runs `node src/server.js`, so they are not retyped); make sure Funnel is on (`tailscale funnel --bg <SANTA_PORT>`) | Start-up line printed |
| 9 | Health check | Open the event page through the Funnel address on a device that is not the host | Page loads |

Deployment strategy: stop-and-start of one process (a few seconds offline). There is no blue-green or canary: one owner, one party.

## Rollback

1. Stop the app.
2. `git checkout <previous release tag>`.
3. If the data changed shape or is wrong, copy the matching backup over `data/santa.db` and delete `data/santa.db-wal` and `data/santa.db-shm`.
4. Start the app, check Funnel is on (`tailscale funnel status`), and run the health check.

## Computer sleep, updates and the backup copy

- From opt-in until the party, set Windows not to sleep while plugged in, and pause Windows updates (or set active hours) so the computer does not restart on its own; after any unplanned restart, run stage 8 and 9 again.
- Backups sit on the same disk as the database. After the opt-in closes and after the draw, also copy the newest backup to a USB stick or another drive the owner keeps; delete those copies when the event is deleted.

## Secrets

The pipeline handles no secrets. Link secrets live only in the database; Tailscale's login is kept by the Tailscale app, not in the repository or settings.

## After the party

Delete the event in the app (removes data and backups, U2), run `tailscale funnel reset` to stop exposing the computer, and stop the app.
