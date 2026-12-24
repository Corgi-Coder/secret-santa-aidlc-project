# Reliability Requirements: U5 Links and recovery

Inputs: `inception/requirements-analysis/requirements.md` (NFR7, NFR8, NFR9, NFR12, NFR13), `inception/domain-design/decisions.md` (ADR-004), team practices (Testing Posture), `construction/u5-links-and-recovery/functional-design/` (BR2.1-BR3.1, BR4.1) and the two listeners U1 built. Revised 2026-12-23 after the owner's by-hand check: the numbered link list, the 10-second live update (BR5.1) and the theme (BR6.1).

## Requirements

| ID | Requirement | How it is checked |
|----|-------------|-------------------|
| NFR7.1 | The owner always has a way back to the organizer link: the terminal shows it at every start (BR3.1), and the host page shows it whenever the app runs (BR2.2). If either the host listener or the main listener cannot start, the app stops with its existing one-line message (as built) | Test: start-up output with and without an event; by-hand: open the host address on the hosting computer |
| NFR7.2 | Showing links and live updates change no data: S2 reads, the live update and the host page make no write and open no write transaction | Code review; test: with the store wrapped so it counts every `run` and `inTransaction` call (the data file is in WAL mode), 20 S2 loads and `/organizer` loads make zero |
| NFR8.1 | U5 stores nothing new and keeps no copy of a link outside the existing secret records; deleting the event makes every link not-found, and an open S2 reloads into not-found at its next update (built by U2; BR5.1) | Code review; test: after delete, the host page shows the no-event text; script test: a 404 update reloads |
| NFR9.1 | The live update treats the server's answer as untrusted page text: a missing part, a non-200 status other than 404, or a network failure leaves the page as it is, writes nothing and tries again at the next check (BR5.1) | Script tests: answers without the parts, 500, and a thrown fetch leave the page unchanged |
| NFR12.1 | U5 is built test-first, and the full suite passes with at least 80% line coverage before the merge into `master` | Done-check command |
| NFR12.2 | `isHostRequest`, the forwarding-header list and the guest ordering are pure functions, apart from page code, and tested directly. The live update takes its timer, visibility, fetch and parser as passed-in values, so tests can drive it (BR5.1) | Code layout; unit and script tests |
| NFR13.1 | U5 adds no tool, package or service | Code review; `package.json` keeps no dependencies |

## Graceful degradation

- **Host listener refused at start-up:** the app does not start, and the message names `SANTA_HOST_PORT` (as built). The owner frees the port or picks another. The start-up message still gives the organizer link once the app runs.
- **Scripts off:** the link list shows every link in a selectable field and a reload shows new guests (BR1.3, BR5.1). The host page's disclosure works without scripts; only Copy and the live update need them.
- **Live update fails or the app stops:** S2 keeps what it shows and tries again at the next check, saying nothing (BR5.1).
