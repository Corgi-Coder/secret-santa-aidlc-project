# Observability Requirements: U2 Event setup

Inputs: `inception/requirements-analysis/requirements.md` (NFR11), team practices (health check after every start) and U1's error log (plain text file at `SANTA_LOG_PATH`, one line per fault, no personal data or secrets).

## Requirements

| ID | Requirement | Measure |
|----|-------------|---------|
| NFR11.1 | Every unexpected fault in a U2 request writes one error-log line with the time, method, address (secret replaced by `***`) and error type, and nothing typed by a person | Test: force a fault in a question save and in the delete; check the line |
| NFR11.2 | A backup copy that cannot be removed writes one line naming the file and the reason (for example "in use"), never its contents | Test |
| NFR11.3 | Refusals (`invalid`, `not-allowed`, `not-found`) are expected answers and are not logged | Test: a refused over-long question writes no line |

## Health and monitoring

No metrics, dashboards or alerts: one owner, one computer, $0 (NFR13). The team's health check after every start (opening the event page from another device) covers U2 too. The owner reads the error log by hand when a page shows "Something went wrong".
