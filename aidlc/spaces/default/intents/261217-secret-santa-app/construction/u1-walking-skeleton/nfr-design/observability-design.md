# Observability Design: U1 Walking skeleton

Inputs: `nfr-requirements/observability-requirements.md` (NFR11), `nfr-requirements/security-requirements.md`, team practices (health check), `nfr-design-questions.md` (Q3).

One owner watches one computer; no metrics service, tracing or dashboards, and nothing leaves the computer (NFR8).

## Error log (NFR11.1)

- One line per error, appended to `SANTA_LOG_PATH`, as tab-separated fields: ISO time, request id (8 random hex characters, also shown on the 500 page as "Reference: <id>"), method, path with every segment after `o`, `p` or `e` replaced by `***`, error kind (`failed`), the error's class name, and the stack's `at …` lines only.
- Never written: request bodies, headers, error message text, names, emails, answers, expectations or secrets.
- `process.on('uncaughtException')` and `unhandledRejection` write the same line with method and path `-`, then exit with code 1 (Q3).
- If the log file cannot be written, one line goes to the terminal's error stream with the same redaction.

## Start-up line (NFR11.2)

`Secret Santa is running at <SANTA_BASE_URL> (listening on <host>:<port>, data <db path>)`; no secrets. U5 adds the organizer link.

## Signals (NFR11.3, NFR11.4)

- Health: after each start, open the event page from another device (team practice).
- Errors: any new line in the log file; the 500 page shows only "Something went wrong. Try again." and the reference id, so a guest can tell the owner which line to look at.
