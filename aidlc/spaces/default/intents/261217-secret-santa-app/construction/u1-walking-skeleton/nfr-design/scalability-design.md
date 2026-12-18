# Scalability Design: U1 Walking skeleton

Inputs: `nfr-requirements/scalability-requirements.md` (NFR10), `nfr-requirements/tech-stack-decisions.md`, `inception/contract-design/contract-summary.md` (simultaneous actions).

## Scaling

One process, one computer, at most 20 guests; no scaling out, partitioning or load balancing. Capacity threshold: none needed below the 20-guest and 20-question caps.

## One after another (NFR10.1, NFR10.2)

- Every changing request runs inside `Store.inTransaction`, which starts with `BEGIN IMMEDIATE` and so takes SQLite's write lock before reading. A second writer waits; it then reads the state the first left, so checks such as "already drawn" or "email taken" see the latest data.
- `busy_timeout` is 5,000 ms; after that the request answers `failed` with nothing changed.
- In one Node process, `node:sqlite` calls are synchronous, so two requests' transactions never interleave inside the process; the lock also protects against the backup command and any second process.
- Tests for NFR10.2 hold the lock from a second connection in a child process so the wait is real; NFR10.1 tests send requests concurrently over HTTP.

## Draw versus join (NFR10.3)

Both run as one immediate transaction; whichever commits second sees the first: a join after the draw is refused as `drawn`, and a draw after the join includes the new guest.

## Repeats (NFR10.4)

Post/Redirect/Get on every form; the page script disables the button after the first press; a repeated join is refused by the unique email key (BR3.5); a repeated draw by the status check (BR4.3).
