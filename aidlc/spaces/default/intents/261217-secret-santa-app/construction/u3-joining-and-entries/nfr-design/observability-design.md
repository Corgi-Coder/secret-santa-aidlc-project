# Observability Design: U3 Joining and entries

Inputs: `construction/u3-joining-and-entries/nfr-requirements/observability-requirements.md` (NFR11.2, NFR11.3), `security-requirements.md` (NFR11.1) and the error log as built (`src/log.js`: one line per fault with time, code, method and the address with secrets replaced by `***`).

U3 adds no log call, metric or dashboard.

- **Faults** (NFR11.2): a thrown error in a U3 handler reaches the server's existing catch, which writes one line through `log.error` and answers the `failed` page or `{ "error": "failed" }`. `log.js` already replaces the segment after `/p/` with `***`, so the field name and secret never appear.
- **Refusals** (NFR11.1): `invalid`, `not-found`, `not-allowed` (full, email-taken, drawn) are answers, not faults, and are never logged.
- **Health** (NFR11.3): the team's by-hand check of opening S3 from another device after each start is enough; S3 now also shows the count, so the owner sees at a glance that the data loaded.
