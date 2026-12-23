# Observability Requirements: U3 Joining and entries

Inputs: `inception/requirements-analysis/requirements.md` (NFR11), the plain-text error log U1 built, and `construction/u3-joining-and-entries/nfr-requirements/security-requirements.md` (NFR11.1).

U3 adds no new log line kind, metric or dashboard. Joins, saves and withdrawals are ordinary guest actions; their refusals are expected and answered on the page, so they are not logged (NFR11.1).

| ID | Requirement | Measure |
|----|-------------|---------|
| NFR11.2 | An unexpected fault in any U3 address writes exactly one error-log line in the format U1 built (time, code, method, address with secrets replaced by `***`) and the guest sees the plain `failed` page or JSON | Test: a forced fault in a field save and in a withdrawal writes one line holding no secret |
| NFR11.3 | The owner can confirm the app is healthy after a start by opening S3 from another device (team health check); U3 needs nothing more | By-hand check from the team practice |
