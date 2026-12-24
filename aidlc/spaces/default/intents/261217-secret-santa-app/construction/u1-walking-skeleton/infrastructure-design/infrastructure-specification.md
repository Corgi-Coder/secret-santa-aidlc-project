# Infrastructure Specification: U1 Walking skeleton (whole app)

Inputs: `construction/u1-walking-skeleton/nfr-design/` (logical-components.md, security-design.md, reliability-design.md, performance-design.md, scalability-design.md, observability-design.md), `nfr-requirements/tech-stack-decisions.md`, `functional-design/functional-spec.md`, `inception/domain-design/components.md` and `decisions.md` (ADR-004), `inception/contract-design/contract-summary.md`, team practices (Deployment) and `infrastructure-design-questions.md` (Q1-Q2, confirmed). U1 sets the infrastructure for every Unit; nothing is in a cloud account.

## Deployment

| Facet | Choice | Rationale |
|-------|--------|-----------|
| Compute model | One Node.js process on the owner's Windows computer, started by hand from `master` | One app, at most 20 people, $0 (team practices, NFR13) |
| Networking: guest ingress | Tailscale Funnel publishes `https://<computer>.<tailnet>.ts.net` (port 443) and forwards to `http://127.0.0.1:<SANTA_PORT>` (Q1) | Fixed address so shared links keep working; encryption in transit; home address hidden; free |
| Networking: host-only ingress | A second listener on `127.0.0.1:<SANTA_HOST_PORT>`; Funnel is never pointed at it (Q2) | Guests' Funnel requests arrive from `127.0.0.1` too, so only the port tells the host apart (ADR-004) |
| Networking: egress | None from the app; Tailscale keeps its own connection | NFR8: no outside services |
| Storage | `data/santa.db` (SQLite, WAL), `data/errors.log`, `data/backups/`; all git-ignored | reliability-design.md, security-design.md |
| Environments | One: the owner's computer. Tests use temporary folders and port 0 | No staging needed for a single party |
| Infrastructure as code | None; settings are environment variables documented in the README, and the Funnel commands are listed in `cicd-pipeline.md` | Nothing to provision beyond two installs |
| Sizing | Under 50 MB memory, data under 1 MB | 20 guests (scalability-design.md) |

## Settings (environment variables)

| Setting | Default | Notes |
|---------|---------|-------|
| `SANTA_BASE_URL` | none (required) | The Funnel address, for example `https://mypc.tail1234.ts.net`; for tests only, `http://127.0.0.1:8080` |
| `SANTA_HOST` | `127.0.0.1` | Both listeners bind here; any other value is refused at start-up while Funnel is the route |
| `SANTA_PORT` | `8080` | Main port; Funnel forwards here |
| `SANTA_HOST_PORT` | `8081` | Host-only port; must differ from `SANTA_PORT` |
| `SANTA_DB_PATH` | `data/santa.db` | |
| `SANTA_LOG_PATH` | `data/errors.log` | |
| `SANTA_BACKUP_DIR` | `data/backups` | Shared by the backup command and delete-event |

No secrets live in settings: the only secrets are the link secrets in the database.

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---------|------|---------------|-------|
| SQLite via `node:sqlite` | database | WAL, `synchronous=FULL`, `busy_timeout=5000`, foreign keys on | One file; online backup or `VACUUM INTO` for copies |
| Tailscale Funnel (free plan) | ingress / TLS / DNS | `tailscale funnel --bg <SANTA_PORT>` on; `tailscale funnel reset` off; HTTPS certificates and Funnel enabled once in the tailnet settings | Installed with the owner's yes when the skeleton is first tried with a guest device |
| Main listener | load-balancer equivalent: request entry | `127.0.0.1:8080`, header timeout 5 s, request timeout 10 s, keep-alive 5 s, 50 connections | Serves everything except the no-link organizer page |
| Host-only listener | admin entry | `127.0.0.1:8081`, same timeouts | Serves only `/organizer` (U5) and its form posts; every other address is S7a |

## Host check (ADR-004, contract C1 open question)

`isHostRequest(requestFacts)` becomes: the request arrived on the host-only listener AND its remote address is `127.0.0.1` or `::1` AND its `Host` header is exactly `127.0.0.1:<SANTA_HOST_PORT>` or `localhost:<SANTA_HOST_PORT>`. The `Host` rule stops DNS rebinding: a web page the owner visits cannot point its own name at `127.0.0.1` and read the organizer page, because its requests carry its own name in `Host`. The host-only listener also answers S7a to any request whose `Host` fails that rule, and the main listener refuses a `Host` that is neither the base address's host nor `127.0.0.1:<SANTA_PORT>`/`localhost:<SANTA_PORT>`. `requestFacts` gains `listener: main | host`. Funnel only reaches the main listener, so no guest request can meet the first condition. Proof, as tests: (1) `/organizer` on the main port answers the identical S7a page, with and without forwarding headers and from `127.0.0.1`; (2) `/organizer` on the host-only port from `127.0.0.1` answers 200 (U5); (3) start-up refuses equal ports; (4) `/organizer` on the host-only port with `Host: evil.example:8081` answers S7a. The by-hand skeleton check also opens `/organizer` through the Funnel address and expects S7a.

## Shared Infrastructure

| Shared Resource | Owner Unit | Consumer Units | Access Boundary |
|-----------------|-----------|----------------|-----------------|
| SQLite database file | U1 | U2-U5 | Only through `Store.inTransaction` and each block's own tables (contract C3) |
| Settings module | U1 | U2 (delete-event backups), U5 (host-only port) | Read-only after start-up |
| Main and host-only listeners | U1 | U2-U5 add routes | Routes declare which listener serves them; default main only |
| Tailscale Funnel | U1 | all | Points only at `SANTA_PORT` |
