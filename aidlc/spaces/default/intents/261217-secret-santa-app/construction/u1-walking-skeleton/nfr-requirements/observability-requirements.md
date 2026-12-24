# Observability Requirements: U1 Walking skeleton

Inputs: `inception/requirements-analysis/requirements.md` (NFR11), `security-requirements.md` (NFR11.1), team practices (health check), `tech-stack-decisions.md`.

The app is watched by one person, the owner, on their own computer. No dashboards, alerting services or tracing; nothing leaves the computer (NFR8).

| ID | Requirement | Measure |
|----|-------------|---------|
| NFR11.1 | Errors go to one log file at `SANTA_LOG_PATH`, one line each: time, request method, address with secrets as `***`, error kind, and the stack's code locations only (no error message text, which could quote typed values); uncaught errors are logged the same way before the process stops; never names, emails, answers, expectations or secrets | Test: a fault triggered while a typed name is being saved leaves no part of that name in the log |
| NFR11.2 | On start the terminal shows one line with the address the app listens on and the data file path, and no secrets (the organizer-link start-up message is added in U5) | Test on start-up output |
| NFR11.3 | Health signal: after every start the owner opens the event page from a device that is not the host computer (team practice); error signal: any new line in the log file | Done-check and release steps |
| NFR11.4 | A `failed` response never shows details to the browser, only "Something went wrong. Try again." (BR5.7) | Test |
