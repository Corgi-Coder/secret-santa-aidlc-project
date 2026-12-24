# Observability Requirements: U5 Links and recovery

Inputs: `inception/requirements-analysis/requirements.md` (NFR11), `inception/domain-design/decisions.md` (ADR-004), the plain-text error log and start-up line U1 built, and `security-requirements.md` (NFR11.1) in this folder. Revised 2026-12-23 after the owner's by-hand check: the numbered link list, the 10-second live update (BR5.1) and the theme (BR6.1).

## Requirements

| ID | Requirement | How it is checked |
|----|-------------|-------------------|
| NFR11.2 | At every start, after the existing running line, the terminal shows either the organizer link and the hosting-computer address, or "No event is set up yet. Create one at http://127.0.0.1:<main port>/" (BR3.1; this computer's address, owner 2026-12-23). This replaces U1's rule that the start line holds no secret, for the terminal only | Test: start the real server as a child process with and without an event, and read its standard output and the error log; code review of `start-santa.example.ps1` |
| NFR11.3 | A fault on S2 or the host page writes exactly one error-log line in U1's format, with secrets replaced by `***`, and shows the `failed` page. A failed live update shows nothing to the organizer and the next one tries again (BR5.1) | Test: a forced fault on each; script test for the quiet failure |
| NFR11.4 | The owner can confirm the guest route is closed to the host page by opening `<Funnel address>/organizer` on a phone and seeing the not-found page | By-hand check (BR4.1 item 5) |
