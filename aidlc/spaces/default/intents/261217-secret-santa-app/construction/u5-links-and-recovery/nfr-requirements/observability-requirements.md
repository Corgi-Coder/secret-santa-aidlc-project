# Observability Requirements: U5 Links and recovery

Inputs: `inception/requirements-analysis/requirements.md` (NFR11), `inception/domain-design/decisions.md` (ADR-004), the plain-text error log and start-up line U1 built, and `security-requirements.md` (NFR11.1) in this folder.

## Requirements

| ID | Requirement | How it is checked |
|----|-------------|-------------------|
| NFR11.2 | At every start, after the existing running line, the terminal shows either the organizer link and the hosting-computer address, or "No event is set up yet. Create one at <base address>/" (BR3.1). This replaces U1's rule that the start line holds no secret, for these lines only: they go to standard output, which is the owner's own window, and never to the error log. Because the link is printed at every start, the start-up output must not be redirected to a file or a service log: `start-santa.example.ps1` and the restart steps run the app in a terminal window, and a comment in the example script says not to redirect its output | Test: start the real server as a child process with and without an event, and read its standard output and the error log; code review of `start-santa.example.ps1` |
| NFR11.3 | A fault on the lookup, the no-script page or the host page writes exactly one error-log line in U1's format, with secrets replaced by `***`, and shows the `failed` page (or the JSON fault answer for the lookup) | Test: a forced fault on each |
| NFR11.4 | The owner can confirm the guest route is closed to the host page by opening `<Funnel address>/organizer` on a phone and seeing the not-found page | By-hand check (BR4.1 item 5) |
