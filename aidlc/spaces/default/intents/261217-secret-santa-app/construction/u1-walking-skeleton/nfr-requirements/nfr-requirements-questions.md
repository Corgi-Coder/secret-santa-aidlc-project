# NFR Requirements Questions: U1 Walking skeleton

Inputs: `construction/u1-walking-skeleton/functional-design/` (functional-spec.md, rules.md, entities.md), `inception/requirements-analysis/requirements.md` (NFR1-NFR13), `inception/contract-design/contract-summary.md`, team practices (`memory/team.md`), project rules (`memory/project.md`) and `docs/carried-over-decisions.md`.

Settled already and carried forward (no question): the targets in NFR1-NFR13 (for example 95% of page requests within 1 second with 20 people, NFR6; $0, NFR13); test-first with at least 80% line coverage run locally before every merge (team practices); nothing new is added without your yes (project rule). On this computer only Git and the AI-DLC tool are installed today, so every stack needs at least one install, which happens only with your yes. The guest route is chosen in Infrastructure Design and the backup method in NFR Design.

## Q1. [Architect] Which technology should the app be built with?

A. Node.js (current long-term-support version) using only what comes built in: its web server, its SQLite database module and its test runner. One install, no extra packages (Recommended)
B. Python using only its standard library (web server, SQLite, unittest); coverage needs one extra package
C. .NET (C#) with ASP.NET Core; a larger install and a few packages for the database and tests
D. Node.js plus a web framework package (for example Express)
X. Other (please specify)

[Answer]: A

## Q2. [Architect] Where should the event data be kept?

It must survive restarts and let two actions at the same moment act one after the other (NFR7, NFR10).

A. A single SQLite database file on your computer, with each change in one transaction (Recommended)
B. A plain data file (JSON) rewritten in full after every change
C. A separate database server (for example PostgreSQL) installed on your computer
X. Other (please specify)

[Answer]: A

## Q3. [Quality] Which test and coverage tools should be used?

A. The test runner and coverage report built into the chosen technology, with the 80% line floor enforced by the test command (Recommended)
B. A separate test library added as a package (for example Vitest or pytest)
C. A hand-written test runner like the one in the previous project
X. Other (please specify)

[Answer]: A

## Q4. [Quality] How should pages be tested beyond the logic?

The skeleton is approved after a guest on another device joins and sees their match.

A. Automated tests send real web requests to the running app and check the pages it returns; the other-device check is done by hand on a phone (Recommended)
B. Add a browser-automation tool (for example Playwright) that clicks through the pages in real browsers
C. A hand-written script that drives headless Edge, as in the previous project
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- **Stack (Q1):** Node.js, current long-term-support version, using only its built-in modules: the web server, the SQLite module and the test runner. Plain JavaScript, no packages. Node.js is installed on this computer only when building starts, and only with your yes then.
- **Data store (Q2):** one SQLite database file on your computer; every change runs in one transaction that takes the write lock at its start, so two actions at the same moment act one after the other (NFR7, NFR10).
- **Tests (Q3):** Node's built-in test runner and coverage report; the test command fails below 80% line coverage. It is the core of the done-check before every merge.
- **Page tests (Q4):** automated tests start the app and send real web requests, checking status, headers and page text; the other-device check for the skeleton is done by hand on a phone.
- **Targets carried forward:** 95% of page requests within 1 second with 20 people (NFR6); secrets of at least 128 bits from the operating system's secure random source (NFR2); errors logged to a file without personal data (NFR11); $0 (NFR13).
- **Left to later stages:** the backup method (NFR Design) and the guest route with its proof that guests never pass the hosting-computer check (Infrastructure Design).

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
