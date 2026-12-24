# Observability Requirements: U4 Draw rules

Inputs: `inception/requirements-analysis/requirements.md` (NFR11), the plain-text error log U1 built, and `security-requirements.md` (NFR11.1) in this folder.

U4 adds no log line kind, metric or dashboard. Whether the draw happened is visible on the organizer page itself (the locked bar).

| ID | Requirement | Measure |
|----|-------------|---------|
| NFR11.2 | A fault while drawing writes exactly one error-log line in U1's format and shows the `failed` page; the transaction is rolled back so nothing half-drawn remains (with NFR7.2) | Test: forced fault, one line, zero matches |
| NFR11.3 | After the draw the owner can confirm it from any device by opening S2: the bar reads "The draw has started. Everything is locked." | By-hand check |
