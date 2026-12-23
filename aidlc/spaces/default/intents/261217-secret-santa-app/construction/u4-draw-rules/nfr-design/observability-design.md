# Observability Design: U4 Draw rules

Inputs: `construction/u4-draw-rules/nfr-requirements/observability-requirements.md` (NFR11.2, NFR11.3), `security-requirements.md` (NFR11.1) and `src/log.js` as built.

- No new log kind. Refusals are not logged (NFR11.1).
- A fault inside the draw transaction is rethrown after rollback by `store.inTransaction`, reaches the server's request fault handler and produces one `log.error` line (U1 format, secret masked) and the `failed` page (NFR11.2). The fault test from reliability-design.md also asserts exactly one new line in the error log.
- The organizer page's bar is the visible signal that the draw happened (NFR11.3); the owner's by-hand check opens S2 from a second device.
