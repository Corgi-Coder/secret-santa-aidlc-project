# Tech Stack Decisions: U1 Walking skeleton (whole app)

Inputs: `nfr-requirements-questions.md` (Q1-Q4, confirmed), `inception/requirements-analysis/requirements.md` (NFR1-NFR13, constraints), team practices (`memory/team.md`), project rules (`memory/project.md`) and `docs/carried-over-decisions.md` (D1-D4 not carried over). U1 sets the stack for every Unit (one app, unit-of-work.md). Today only Git and the AI-DLC tool are installed on the owner's computer.

## Decisions

| # | Area | Choice | Requirement IDs |
|---|------|--------|-----------------|
| TS1 | Runtime and language | Node.js, the current long-term-support line at install time (24 or later, which carries the built-in SQLite module), plain JavaScript as ES modules; no packages, no build step | NFR12.1, NFR13.1 |
| TS2 | Web server | Node's built-in `node:http` module; pages are built as HTML strings by small render functions that escape every value | NFR3.1, NFR6.1 |
| TS3 | Data store | One SQLite database file through Node's built-in `node:sqlite` module; write-ahead log, full sync; every change in one transaction started with an immediate write lock | NFR7.1, NFR7.2, NFR10.1 |
| TS4 | Randomness | `node:crypto` secure random bytes for secrets, the event id and the draw's random source | NFR2.1, NFR12.2 |
| TS5 | Tests and coverage | Node's built-in test runner (`node --test`) with its built-in coverage, failing below 80% line coverage | NFR12.1 |
| TS6 | Page tests | Tests start the app on a free local port with a temporary database file and send real requests with the built-in `fetch`; the skeleton's other-device check is done by hand on a phone | NFR12.3 |
| TS7 | Error log | A plain text file on the owner's computer written with `node:fs` | NFR11.1 |
| TS8 | Front end | Server-built HTML with one small stylesheet and one small script file (Copy buttons, "…ing" button states); pages work without the script | NFR4.1, NFR5.1 |

## Rationale and Alternatives Rejected

**Context.** The owner said "let AI-DLC decide" the stack, every new tool needs the owner's yes, the budget is $0, the app is small (one event, at most 20 people) and runs on the owner's computer, and the team works test-first with 80% coverage.

**Decision.** Node.js with built-in modules only (Q1 A, Q2 A, Q3 A, Q4 A): one install covers the server, the database, randomness, tests and coverage.

**Consequences.** Exactly one new tool (Node.js) is installed, when building starts and with the owner's yes then. There are no packages to update or audit. Page markup is hand-built, so escaping is centralised in one render helper and tested with the NFR3 test string. `node:sqlite` is newer than the rest of Node; if a release changes it, only the data-store module changes.

**Alternatives rejected.**
- Python standard library (Q1 B): equally small, but coverage needs an extra package, and the owner's previous project was JavaScript.
- .NET with ASP.NET Core (Q1 C): a larger install and several packages for a 20-person app.
- Node.js with Express (Q1 D): adds a package for routing the app can do in a few dozen lines.
- A JSON file (Q2 B): no safe one-after-another writes or partial-write protection without writing that machinery by hand (NFR7, NFR10).
- A database server (Q2 C): a second install and service to keep running, for 20 rows.
- A separate test library or a hand-written runner (Q3 B, C): the built-in runner already has coverage and a threshold.
- Browser automation (Q4 B, C): a large download or a hand-written driver; the pages are server-built, so request-level tests reach almost all behaviour, and the device check is by hand as the team practice already says.

**Security implications.** No third-party code runs in the app. Secrets come from the operating system's secure random source. Escaping and a strict content security policy (NFR3.2) guard against typed text running as code.

## Commands (fixed once Node.js is installed)

| Purpose | Command |
|---------|---------|
| Run the app | `node src/server.js` (settings from environment variables, see reliability-requirements.md) |
| Full test suite with coverage floor | `node --test --experimental-test-coverage --test-coverage-lines=80` |

The exact flags (including excluding test files from coverage) are confirmed against the installed version in Code Generation, and the installed Node.js version is recorded there and in the project's settings so later Units build on the same one; the done-check uses the test command plus the by-hand checks.
