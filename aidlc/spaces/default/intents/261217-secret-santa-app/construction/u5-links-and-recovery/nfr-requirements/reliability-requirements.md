# Reliability Requirements: U5 Links and recovery

Inputs: `inception/requirements-analysis/requirements.md` (NFR7, NFR8, NFR9, NFR12, NFR13), `inception/domain-design/decisions.md` (ADR-004), team practices (Testing Posture), `construction/u5-links-and-recovery/functional-design/` (BR2.1-BR3.1, BR4.1) and the two listeners U1 built.

## Requirements

| ID | Requirement | How it is checked |
|----|-------------|-------------------|
| NFR7.1 | The owner always has a way back to the organizer link: the terminal shows it at every start (BR3.1), and the host page shows it whenever the app runs (BR2.2). If either the host listener or the main listener cannot start, the app stops with its existing one-line message (as built) | Test: start-up output with and without an event; by-hand: open the host address on the hosting computer |
| NFR7.2 | Showing links changes no data: the lookups, the no-script page and the host page make no write and open no write transaction | Code review; test: with the store wrapped so it counts every `run` and `inTransaction` call (the data file is in WAL mode, so its own change counter cannot show a write), 10 lookups, 10 no-script pages and 10 host-page loads make zero such calls |
| NFR8.1 | U5 stores nothing new and keeps no copy of a link outside the existing secret records; deleting the event still makes every link not-found (built by U2) | Code review; test: after delete, the host page shows the no-event text and an old lookup answers 404 |
| NFR9.1 | The `guest` query field and the `guestId` path segment are treated as opaque text: longer than 64 characters, empty or repeated, they get the 404 answer, never an error | Test: a 10,000-character id, an empty id, `?guest=a&guest=b` |
| NFR12.1 | U5 is built test-first, and the full suite passes with at least 80% line coverage before the merge into `master` | Done-check command |
| NFR12.2 | `isHostRequest`, the forwarding-header list and the picker ordering are pure functions, apart from page code, and tested directly; the request facts are passed in | Code layout; unit tests |
| NFR13.1 | U5 adds no tool, package or service | Code review; `package.json` keeps no dependencies |

## Graceful degradation

- **Host listener refused at start-up:** the app does not start, and the message names `SANTA_HOST_PORT` (as built). The owner frees the port or picks another. The start-up message still gives the organizer link once the app runs.
- **Scripts off:** the picker opens the no-script page (BR1.4). The host page's disclosure works without scripts; only Copy needs them.
