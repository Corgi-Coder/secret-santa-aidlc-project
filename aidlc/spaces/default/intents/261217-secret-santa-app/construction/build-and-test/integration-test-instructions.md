# Integration Test Instructions: Secret Santa app

Inputs: every Unit's `code-generation/unit-test-instructions.md` and `code-summary.md` (U1-U5), and `inception/contract-design/contract-summary.md` (C1 web addresses, C2 block functions, C3 stored data).

## What counts as integration here

The app is one Node.js process with five blocks (Event, Guests, Draw, Access, Pages) sharing one SQLite file. The key boundaries are:

| Boundary | Covered by |
|----------|-----------|
| Browser ↔ app over HTTP (C1), on both listeners | Request tests in every Unit (`fetch` and raw requests against `startTestApp()`, which binds both the main and the host-only listener on port 0) |
| Pages ↔ blocks inside one transaction (C2, ADR-005) | Request tests for join, withdraw, question delete, take-part, draw and event delete; fault-injection tests that check nothing half-done remains |
| Blocks ↔ data store (C3) | Real SQLite files in temporary folders; close-and-reopen tests |
| Simultaneous requests (NFR10) | `simultaneous.test.js` (U3, U4) and `race.test.js` (U5): both orders directly, then 20 rounds of `Promise.all` over HTTP |
| Whole journeys through the real program | `skeleton.e2e.test.js` (U1), `organizer.e2e.test.js` (U2), `guest.e2e.test.js` (U3), `draw.e2e.test.js` (U4), `startup.e2e.test.js` (U5): each starts `src/server.js` as a child process |
| Page script ↔ page HTML | `site-js-*.test.js` with the fake document U2 built (runs in Node, not a browser) |

## Test framework setup

- Node.js's built-in `node:test` and `node:assert/strict`, with no packages.
- Each test file makes its own temporary folder for the database, log and backups, and removes it after.
- Test data: made-up names and `@example.com` emails; `fixedRandom` where a fixed draw or secret helps.

## How to run

All integration tests run as part of the full suite:

```
"C:/Program Files/nodejs/node.exe" --test --experimental-test-coverage --test-coverage-lines=80 --test-coverage-exclude="test/**" "test/**/*.test.js"
```

Only the end-to-end journeys:

```
"C:/Program Files/nodejs/node.exe" --test "test/**/*.e2e.test.js"
```

## Coverage target

At least 80% line coverage of `src/` on the full suite (team practice); the threshold is never lowered.

## Not covered in Node

Page-script tests use a fake document in Node, so they are integration evidence, not browser evidence. Keyboard use, zoom, narrow screens and the Funnel route from a guest's own phone are the by-hand checks in each Unit's `unit-test-instructions.md`.
