# Observability Design: U2 Event setup

Inputs: `construction/u2-event-setup/nfr-requirements/observability-requirements.md` (NFR11.1-NFR11.3) and U1's observability design (one plain-text error log at `SANTA_LOG_PATH`, redaction of secrets in addresses, no personal data).

## Logging

U2 adds no new log or format; it uses U1's error-line writer.

| Event | Line written | ID |
|-------|--------------|----|
| Unexpected fault in a U2 request | U1's line: time, method, address with the secret as `***`, error type and message from code (never a typed value) | NFR11.1 |
| Compaction or checkpoint failed after a delete | `time delete-compact-failed step=vacuum|checkpoint error=<code>` | NFR11.1 |
| A backup copy could not be removed | `time backup-not-removed file=<file name> error=<code such as EBUSY>` | NFR11.2 |
| Refusals (`invalid`, `not-allowed`, `not-found`) | nothing | NFR11.3 |

The address of `/deleted/{token}` is redacted like a secret. Error messages from block functions are fixed strings; a fault's message never includes a question's wording or a name.

## Health and SLOs

No metrics, dashboards, alerts or tracing: one owner, one computer, $0. The team's health check (open the event page from another device after each start) covers U2. NFR6's 95%-under-1-second target is checked by the request-level performance test before each merge, not measured in production.
