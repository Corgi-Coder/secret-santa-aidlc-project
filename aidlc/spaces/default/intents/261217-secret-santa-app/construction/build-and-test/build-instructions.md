# Build Instructions: Secret Santa app

Inputs: every Unit's `construction/<unit>/code-generation/code-summary.md` and `unit-test-instructions.md` (U1-U5), U1's `infrastructure-design/infrastructure-specification.md` and `cicd-pipeline.md`, and `package.json`.

## Dependencies

- **Node.js** (installed for U1 at `C:\Program Files\nodejs`; verified with `node --version` → `v26.15.1`). The app needs a Node.js with `node:sqlite` and the built-in test runner and coverage.
- **No packages.** `package.json` has no `dependencies` or `devDependencies`, so there is no `npm install` step (NFR13.1 in every Unit).
- **Tailscale** (installed with the owner's yes at the U1 skeleton check). It is needed only for guests to reach the app, not to build or test it.

## Environment setup

Settings are environment variables (U1 `infrastructure-specification.md`). `start-santa.example.ps1` sets them; copy it to the git-ignored `start-santa.ps1` and fill in the Funnel address.

| Setting | Default | Notes |
|---------|---------|-------|
| `SANTA_BASE_URL` | none (required) | The Funnel address, for example `https://<computer>.<tailnet>.ts.net` |
| `SANTA_HOST` | `127.0.0.1` | Both listeners bind here; anything else is refused |
| `SANTA_PORT` | `8080` | Main port; Funnel forwards here |
| `SANTA_HOST_PORT` | `8081` | Host-only port for `/organizer` (U5); Funnel never points here |
| `SANTA_DB_PATH` | `data/santa.db` | Use `data/check.db` for by-hand checks |
| `SANTA_LOG_PATH`, `SANTA_BACKUP_DIR` | under `data/` | Git-ignored |

## Build

There is no compile, bundle or transpile step: the app is plain JavaScript ES modules run by Node.js. "Building" means checking that the program starts:

```
powershell -File start-santa.ps1
```

The terminal should show the line "Secret Santa is running at …", then either the organizer link and the hosting-computer address, or "No event is set up yet. Create one at …" (U5). Run it in a terminal window and do not redirect its output: it prints the organizer link.

## Build verification

The done-check (team practice) is the full test suite with the 80% line-coverage floor, from the project root:

```
"C:/Program Files/nodejs/node.exe" --test --experimental-test-coverage --test-coverage-lines=80 --test-coverage-exclude="test/**" "test/**/*.test.js"
```

It must exit 0. `npm test` runs the same command. The by-hand checks in each Unit's `unit-test-instructions.md` complete the done-check before a merge into `master`.

## Troubleshooting

- **"port … is already in use (SANTA_PORT)" or "(SANTA_HOST_PORT)":** another copy is running. Stop it, or choose another port.
- **"the data file … could not be opened":** check `SANTA_DB_PATH` and that `data/` exists.
- **`SANTA_BASE_URL` refused:** it must be an absolute `http`/`https` address with no path.
- **Guests can't reach the app:** check `tailscale funnel status` points at `SANTA_PORT`.
