# Monitoring Design: U1 Walking skeleton

Inputs: `nfr-design/observability-design.md`, `nfr-requirements/observability-requirements.md`, `nfr-requirements/performance-requirements.md`, `infrastructure-specification.md`, team practices (health check). One owner, one computer, no monitoring service (NFR8, NFR13).

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|--------|--------|-----------|----------------|
| New error lines | `data/errors.log` | Any new line | Every `failed` request is logged (NFR11.1) |
| Page answers from another device | By-hand health check through the Funnel address | Loads within about 1 second | The guest route works (NFR7.5, NFR6.1) |
| p95 page time with 20 guests | Request test in the suite | Under 1,000 ms | NFR6.1 |
| Line coverage | Test command | At least 80% | NFR12.1 |

## Alerts

| Alert | Condition | Severity | Routes to |
|-------|-----------|----------|-----------|
| Start-up refused | A setting missing or wrong, port in use | High | The owner's terminal (one line, exit code 1) |
| App stopped | Uncaught error | High | The log line plus the terminal; the owner restarts by hand |
| Guest reports a problem | Guest reads "Something went wrong" with a reference | Medium | The guest tells the owner; the owner finds the line by reference |

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|-----|-----------|--------------------|
| Page answers within 1 second at the host | 95% | Per test run of 100 requests with 20 guests |
| Health check passes after each start | 100% of starts | Each release from opt-in until the party |

## Logs & Tracing

One tab-separated error log (observability-design.md); a request id ties a guest's 500 page to its log line. No tracing: one process. No dashboard: the owner reads the log file. Tailscale's own admin page shows whether Funnel is on.
