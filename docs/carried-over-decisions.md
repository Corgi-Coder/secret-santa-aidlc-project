# Decisions carried over from wheelname-aidlc-project

Source: `Corgi-Coder/wheelname-aidlc-project` (local copy in
`C:\Users\Ramage\my-aidlc-project`), memory files `team.md` and `project.md`,
as affirmed there on 2026-12-13 and 2026-12-14.

These are **candidates** for this project's practices-discovery stage. They are
not yet affirmed here: affirm, change or drop each one at that gate.

## Likely to carry over as they are

| # | Decision in wheelname | Why it probably still fits |
|---|---|---|
| C1 | One-person project; git repo on the owner's computer with a public copy on GitHub (`origin`). | Same owner, same setup. |
| C2 | Long-lived branch is `master` (no `main`, `develop` or release branches). Each piece of work gets a short-lived branch from an up-to-date `master`, merged locally into `master` when done, then `master` is pushed. No pull requests. Nothing committed straight onto `master`. | Owner decision, 2026-12-14. |
| C3 | Tests before the code (TDD): for each requirement, write the failing test first, then the code that makes it pass; keep every existing test green. | Owner chose TDD deliberately for the second wheelname intent. |
| C4 | Add or update a test for each requirement added or changed; change an existing test only when its requirement changed. | General rule, not wheel-specific. |
| C5 | NEVER add a library or framework without asking the project owner first and getting a yes. | General rule. Matters more here, since a shared app may need a server. |
| C6 | Treat text typed by a user (there: names) as plain text, never as HTML, code or part of a CSS selector. | Even more important here: guests type names, emails and answers that other guests see. |
| C7 | Before a gate is approved, ask the owner a direct question about anything visible that could look wrong or be hard to read (text direction, size, position, colour). Noting it in a report is not enough, and this holds when Construction runs automatically. | General UI-review rule. |
| C8 | Definition of done: a `/done-check` reports PASS (with any by-hand checks done by a person) before work is merged into `master`. | Wheelname has a `done-check` skill; it would need adapting to this app's test command. |
| C9 | Code style: no formatter/linter config, 2-space indent, single quotes, semicolons, LF line endings; camelCase names, UPPER_SNAKE constants, kebab-case CSS classes and `data-testid` values; requirement IDs (e.g. `FR5.1`) in comments next to the code that satisfies them; pure logic kept apart from page code, with randomness passed in so tests can fix it. | The randomness rule fits the Secret Santa draw directly. |

## Probably do NOT carry over: decide in Inception

| # | Decision in wheelname | Why it may not fit |
|---|---|---|
| D1 | ALWAYS keep the app runnable by double-clicking `index.html`, with no network, server, build step or install. | Secret Santa is used by several people on different devices (the organizer and each guest), so their data has to be shared. That normally needs a server or hosted store. |
| D2 | No deployment or hosting; GitHub only holds the code. | Guests need a URL to opt in and see their match, so some hosting is probably in scope. |
| D3 | Hand-written in-browser test runner with no packages; automated runs in headless Edge. | Depends on the stack chosen for D1/D2. |
| D4 | Classic scripts only, no ES modules, no build step. | Tied to D1. |

## Open question for Inception

The stack is undecided (owner: "let AI-DLC decide"). Node.js is not installed
on this machine yet; Git, the GitHub CLI and the `aidlc` CLI are.
