# Code Summary: U1 Walking skeleton

Built from the approved `code-generation-plan.md` (22 steps), test-first per the Testing Contract. Stack: Node.js v26.15.1 (installed with `winget install OpenJS.NodeJS.LTS`, the owner's yes given by approving the plan), built-ins only; `node:sqlite` needs no flag and has the `backup` function. No packages.

## Files created or modified

| Area | Files |
|------|-------|
| Project | `package.json` (type module, no dependencies, scripts `start`, `test:u1`, `test`, `backup`); `start-santa.example.ps1`; `.gitignore` (the owner's file: added `data/`, `*.db`, `*.db-wal`, `*.db-shm`, `*.log`, `start-santa.ps1`, `coverage/` below the AI-DLC block, so no personal data reaches GitHub) |
| Shell and adapters | `src/server.js`, `src/settings.js`, `src/store.js`, `src/log.js`, `src/random.js`, `src/backup.js` |
| Building blocks | `src/blocks/access.js`, `event.js`, `guests.js`, `draw.js` |
| Pure logic | `src/logic/matches.js`, `src/logic/validate.js` |
| Pages | `src/pages/render.js`, `routes.js`, `create-event.js` (S1), `organizer.js` (S2), `event-page.js` (S3), `welcome.js` (S4), `entry.js`, `match.js` (S6), `not-found.js` (S7a), `join-closed.js`, `fault.js` |
| Browser | `public/site.css`, `public/site.js` |
| Tests | `test/u1/` (21 test files and 2 helpers) |

`README.md` is unchanged.

## How to run

- Tests for this Unit: `node --test "test/u1/**/*.test.js"`
- Full suite with the coverage floor: `node --test --experimental-test-coverage --test-coverage-lines=80 --test-coverage-exclude="test/**" "test/**/*.test.js"`
- Start: copy `start-santa.example.ps1` to `start-santa.ps1` (git-ignored), set `SANTA_BASE_URL`, run it. Shells opened before the install need `C:\Program Files\nodejs` on PATH (open a new terminal).
- Backup: `node src/backup.js`.
- Guest route: Tailscale Funnel, installed by the owner when first trying a guest device (see `unit-test-instructions.md`).

## Key implementation decisions

- The Draw block takes `computeMatches` as a dependency (the server passes the real one), because the plan built the blocks before the pure logic.
- Every redirect that carries a secret also sends `no-referrer` and `no-store`.
- A `Host` not on the allow list and refused cross-site posts both answer the identical S7a page with 404.
- Logged addresses replace the segment after `o`, `p` or `e` with `***` and drop the query string.
- The host-only listener answers S7a to every address in U1; U5 adds `/organizer`.

## Wording with no mockup source (owner kept all three on 2026-12-18)

- Draw with fewer than 2 people: "At least 2 people must join first." (adapted from the mockup's U4 "At least 3 …").
- Body over 64 KB: "Error: Too much text was sent, so nothing was saved." / "Go back, shorten what you typed and try again." (400).
- On S1 neither take-part option starts chosen (the mockup pre-selects Yes), so the rule "Choose whether you take part." can be met.

## Test coverage summary

- 129 tests, 129 pass (unit-scoped command, about 9 s; rerun on 2026-12-18 and confirmed).
- Full suite with the 80% floor: exit 0; 98.36% lines, 93.69% branches, 98.31% functions; lowest `src/` file `backup.js` 91.95%. The report also counts `public/site.js` (95.06%) because only `test/**` is excluded.
- Red runs recorded for Steps 4, 7, 10, 13, 16 and 19 (each failed on the missing module or assertions before the code was written). Step 20's end-to-end test passed on first run because every module it uses already existed.
- Extra test files beyond the plan: `random.test.js`, `performance.test.js` (NFR6.1 p95 under 1,000 ms over 100 mixed requests with 20 guests; NFR6.2 draw for 20 under 1,000 ms).

## Tests written but not executed

None: every test file ran and passed. Not covered by an automated test: the uncaught-exception and unhandled-rejection handlers in `main()`; focus moving to "Your links" after creation; the by-hand half of the skeleton check (Tailscale Funnel, a phone on mobile data, keyboard, 200% zoom, 320 px), which is the owner's step in `unit-test-instructions.md`.

## Deviations from the plan

1. Draw block gets its matching function passed in (above).
2. Two extra test files (above).
3. The "post with `Origin: null`" case uses the `/o/` draw post, as U1 has no `/p/` post; a join post with `Origin: null` is also accepted.
4. Small placeholder static files existed between Steps 14 and 17.
5. Two test assertions decode `&#39;` before comparing fixed wording; a fake-element fix in `site-js.test.js`. No requirement changed.
6. Steps 5 and 6 were ticked with a shell edit instead of a file tool; the result is the same two checkboxes.
