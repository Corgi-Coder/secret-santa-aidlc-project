# Code Generation Plan: U1 Walking skeleton

## Summary

- Builds: the thin end-to-end app (create event, join from another device, draw, see your match) on Node.js built-ins, plus the backup command; first installs Node.js LTS, a new tool that needs the owner's yes
- Touches: `package.json`, `src/` (server, settings, store, blocks, logic, pages, backup), `public/site.css`, `public/site.js`, `test/u1/`, and adds `data/` and the database/log patterns to the existing `.gitignore`
- Tests: about 75 node:test tests: unit tests for logic, store and blocks; request tests over real HTTP for every page; one end-to-end skeleton test

Inputs: `construction/u1-walking-skeleton/functional-design/` (functional-spec.md, rules.md, entities.md), `nfr-requirements/` (all), `nfr-design/` (all), `infrastructure-design/` (all), `inception/contract-design/contract-summary.md`, `inception/domain-design/components.md`, `inception/units-generation/unit-of-work.md`, `inception/requirements-analysis/requirements.md`, `inception/refined-mockups/mockups.md` (exact wording, S1-S7a). Stories: US1.1, US1.2, US2.2, US2.4, US4.3, US5.1, US6.4 and U1's share of US4.4.

Method: TDD, per the Testing Contract. For each layer: Red (write the failing tests and record the failing output of the unit-scoped command), Green (just enough code), Refactor (tests stay green), then the whole suite stays green. Code style: 2 spaces, LF, single quotes, semicolons, camelCase, UPPER_SNAKE constants, kebab-case CSS classes and `data-testid` values, requirement IDs in comments. No packages: only `node:` modules.

## Steps

### Setup

- [x] **Step 1: Install Node.js LTS (owner's yes given by approving this plan).** Run `winget install OpenJS.NodeJS.LTS`, then confirm `node --version` is 22.13 or newer (24.x expected) and that `node -e "require('node:sqlite')"` works without a flag. If `node:sqlite` still needs `--experimental-sqlite` on the installed version, add that flag to every command in `package.json` and `unit-test-instructions.md` and note it in the code summary. (TS1, TS3)
- [x] **Step 2: Project structure and production configuration skeleton.** `package.json` with `"type": "module"`, `"private": true`, no dependencies, `"engines": { "node": ">=22.13" }`, and scripts `start` (`node src/server.js`), `test:u1`, `test` (full suite with coverage) and `backup` (`node src/backup.js`). Create the folders of `logical-components.md` Layout. Add to the existing `.gitignore`, below the AI-DLC block: `data/`, `*.db`, `*.db-wal`, `*.db-shm`, `*.log`, `start-santa.ps1`, `coverage/` (needed so no personal data reaches GitHub; NFR1.1, NFR8.1). (US1.1)
- [x] **Step 3: Bootstrap the test runner.** `test/u1/helpers/` with `startTestApp()` (temporary folder from `fs.mkdtemp` inside the OS temp dir, a temporary database, main and host-only ports 0, a fixed base address, returns both URLs and a `close()`), `fixedRandom(seq)` and `seedQuestions(store, list)`. A first smoke test `test/u1/runner.test.js` proves the command runs. Record the exact unit-scoped command in `unit-test-instructions.md`. (NFR12.3)

### Data model / database behavior (Store; contract C3, entities.md)

- [x] **Step 4: Red.** `test/u1/store.test.js`: schema is created on an empty file with tables `event` (event_id PK, name, gift_expectations, organizer_takes_part, status CHECK in open/drawn, created_at), `question` (question_id PK, event_id FK, text, required, position, UNIQUE(event_id, position)), `guest` (guest_id PK, event_id FK, name, email, email_key UNIQUE, is_organizer, joined_at), `answer` (answer_id PK, guest_id FK, question_id FK, text, UNIQUE(guest_id, question_id)), `match` (giver_guest_id PK FK, recipient_guest_id UNIQUE FK, CHECK giver <> recipient, drawn_at), `link_secret` (secret PK, kind CHECK in organizer/guest/removed, subject_id, created_at); pragmas WAL, synchronous FULL, foreign_keys ON, busy_timeout 5000; `inTransaction` commits, rolls back on throw, rejects a promise-returning `fn` (rolls back and throws); a second connection waits on the immediate lock rather than interleaving. Record the failing output. (entities.md, NFR7.1, NFR7.2, NFR10.2, NFR10.3, NFR10.4)
- [x] **Step 5: Green.** `src/store.js`: `openStore(path)`, schema creation, `inTransaction(fn)` with `BEGIN IMMEDIATE`/`COMMIT`/`ROLLBACK`, `close()`.
- [x] **Step 6: Refactor** while green; run the whole suite.

### Repository / data access (blocks own their tables; components.md)

- [x] **Step 7: Red.** `test/u1/access.test.js`, `event.test.js`, `guests.test.js`, `draw-block.test.js`: Access creates 22-character base64url secrets from 16 random bytes, redraws on a collision, resolves only its own kind (BR2.1, BR2.2), makes removed markers (BR2.6); Event creates once and refuses a second event (BR1.3), locks open to drawn once (BR1.4); Guests stores guest, answers and secret together and refuses a taken email key (BR3.4, BR3.5), removes a guest (BR3.6); Draw stores one Match per giver and reads `matchFor(guestId)` only (BR4.3, BR4.4). Record the failing output.
- [x] **Step 8: Green.** `src/blocks/access.js`, `event.js`, `guests.js`, `draw.js`, each taking the store and the random source.
- [x] **Step 9: Refactor** while green; run the whole suite.

### Business logic (pure, randomness passed in; NFR12.2)

- [x] **Step 10: Red.** `test/u1/matches.test.js`: derangement for 2..20 ids, never self, every id once as giver and once as recipient (BR4.1); the same fixed random gives the same result, and over many seeded runs all 2 derangements of 3 appear with roughly equal counts (BR4.2); fewer than 2 ids throws; a random that always yields the identity order fails after 1,000 shuffles. `test/u1/validate.test.js`: BR1.1, BR1.2, BR3.1-BR3.3 limits counted in code points after trimming, exact mockup messages, email form and lower-cased key, missing take-part choice "Error: Choose whether you take part.". `test/u1/settings.test.js`: required `SANTA_BASE_URL` absolute http/https with no path beyond "/", trailing "/" removed (BR2.4); defaults; equal ports refused; `SANTA_HOST` other than 127.0.0.1 refused. Record the failing output.
- [x] **Step 11: Green.** `src/logic/matches.js` (`computeMatches(ids, random)`, Fisher-Yates from `random`), `src/logic/validate.js`, `src/settings.js` (`loadSettings(env)`), `src/random.js` (secure source from `node:crypto` and the integer helper).
- [x] **Step 12: Refactor** while green; run the whole suite.

### API / endpoint (Server shell and Pages over real HTTP; NFR12.3)

- [x] **Step 13: Red.** Request tests with `fetch` against `startTestApp()`:
  - `test/u1/create-event.test.js` (WF2, US1.1, US1.2): S1 form; valid post → 303 to `/o/{secret}`; S2 shows both full links from the base address with Copy and the keep-private note; each invalid field → 400 with field messages, summary and typed values kept; second event → 409 "An event is already set up.".
  - `test/u1/join.test.js` (WF3, WF4, US2.2, US2.4): S3 with seeded questions in position order and "(optional)"; valid join → 303 to `/p/{secret}/welcome` and S4; invalid → 400 with messages and typed values; taken email → 409 with the mockup message; two simultaneous posts with the same email store the guest once (AC2.2.5); join after the draw → 409 and the closed text, whatever the input.
  - `test/u1/personal-link.test.js` (WF5, US5.1): before the draw the read-only entry and "The draw hasn't started yet."; after the draw S6 with name, gift expectations, every answer in order and "(No answer)" for blanks, "Keep it secret!"; no other guest's match appears.
  - `test/u1/draw.test.js` (WF6, US4.3): with 2+ guests → 303 and S2 shows "The draw has started." and no matches (BR5.8); a second draw → 409; fewer than 2 → 409.
  - `test/u1/not-found.test.js` (WF7, US6.4): unknown, mistyped and wrong-kind `/o/`, `/p/`, `/e/` and unlisted addresses all return 404 with byte-identical S7a.
  - `test/u1/security.test.js`: headers on every response (strict CSP with no inline script, nosniff, frame-ancestors none); `no-store` on every HTML page and `no-referrer` on `/o/` and `/p/`; typed `<script>`, quotes and `&` come back as text (BR5.1, NFR3); body over 64 KB refused; cross-site post rules (a `/p/` post with `Origin: null` accepted; `POST /events` with `Sec-Fetch-Site: cross-site` refused; with both headers missing accepted); only `/site.css` and `/site.js` served and `/../` paths go to S7a; main-port `Host` not on the allow list refused; host-only listener answers S7a to every address in U1, including `/organizer` with a foreign `Host` (ADR-004 groundwork for U5).
  - `test/u1/faults.test.js` (WF8, BR5.7, NFR11): an injected fault gives 500 "Something went wrong. Try again." with a reference id, rolls back (no partial join), and the log line holds the reference and `***` in place of secrets and no names, emails or answers; start-up with a missing base address or a port in use exits 1 with a plain message (NFR7.3, NFR7.4).
  Record the failing output.
- [x] **Step 14: Green.** `src/server.js` (start-up from settings, two listeners on `SANTA_HOST` with header 5 s, request 10 s, keep-alive 5 s and 50 connections, routing, headers, Host and cross-site checks, body limit, error handler with request id, uncaught-error handler), `src/log.js` (tab-separated redacted lines), `src/pages/render.js` (the `html` tagged-template escaping helper), `src/pages/` one file per screen S1, S2, S3, S4, entry, S6, S7a, closed-join text and the 500 page, with the mockups' exact wording, `data-testid` on every interactive element and kebab-case classes.
- [x] **Step 15: Refactor** while green; run the whole suite.

### Frontend behavior (`public/site.js`, `public/site.css`)

- [x] **Step 16: Red.** `test/u1/site-js.test.js`: the progressive-enhancement script is tested as plain functions with a small fake document: on submit the button reads "Creating…", "Joining…" or "Starting…" and is disabled (BR5.2); Copy writes the link and shows "Copied" in a polite live region, and selects the text when the clipboard fails (BR5.4); focus moves to the error summary when present (BR5.3). Pages test: skip link first, labels tied to fields, error summary links to fields (BR5.6). Record the failing output.
- [x] **Step 17: Green.** `public/site.js` (no inline script; exported functions plus a small start-up hook), `public/site.css` (refined-mockups palette, visible focus, long words wrap, 320 px layout; NFR4, NFR5).
- [x] **Step 18: Refactor** while green; run the whole suite.

### Environment, backup and the skeleton path

- [x] **Step 19: Red then Green: backup.** `test/u1/backup.test.js`: `node src/backup.js` with `SANTA_DB_PATH` and `SANTA_BACKUP_DIR` writes `santa-YYYYMMDD-HHMMSS.db` that passes `PRAGMA integrity_check` and holds every committed change while the app is running; falls back to `VACUUM INTO` when the backup function is missing (NFR7.6). Then `src/backup.js`.
- [x] **Step 20: Red then Green: end-to-end skeleton.** `test/u1/skeleton.e2e.test.js`: start the real `src/server.js` as a child process with temporary settings; organizer creates the event; two guests join through the event link; the organizer starts the draw; each guest's personal link shows S6 with the other as recipient. This is the automated half of the skeleton verification; the by-hand half (a guest on another device through Tailscale Funnel) is in `unit-test-instructions.md`. `.gitignore` coverage test: `data/santa.db`, `data/errors.log` and `data/backups/x.db` are ignored (`git check-ignore`).
- [x] **Step 21: Environment configuration.** `start-santa.example.ps1` (committed; the owner copies it to the git-ignored `start-santa.ps1` and fills in the Funnel address) that sets the `SANTA_*` settings and runs `node src/server.js`. Run the full suite with the 80% coverage floor.
- [x] **Step 22: Documentation and traceability.** Requirement IDs in code comments; `code-summary.md` with how to run, test, back up, and the Tailscale steps (install with the owner's yes when first trying a guest device); `source-manifest.json`; `traceability.json`. The existing `README.md` is left as it is.

## Story to step map

| Story | Steps |
|-------|-------|
| US1.1 Create the event | 4-6, 7-9 (Event), 10-12 (validate), 13-15 (create-event), 16-18 |
| US1.2 Organizer links | 7-9 (Access), 13-15 (create-event, S2), 16-18 (Copy) |
| US2.2 Join | 7-9 (Guests), 10-12, 13-15 (join), 16-18 |
| US2.4 Welcome with personal link | 13-15 (join, S4), 16-18 (Copy) |
| US4.3 Start the draw | 7-9 (Draw), 10-12 (matches), 13-15 (draw) |
| US4.4 (U1 share: lock, refusals) | 7-9 (Event lock), 13-15 (join after draw, second draw) |
| US5.1 See my match | 7-9 (matchFor), 13-15 (personal-link) |
| US6.4 Unknown link | 13-15 (not-found) |
| Skeleton | 19-21 |

## Testing Contract

```json
{
  "version": 1,
  "methodology": "tdd",
  "source": "team",
  "ordering": "For each requirement, write a failing test first, then write the code that makes it pass, then run the whole suite and keep it green.",
  "scope": "mvp",
  "test_strategy": "standard",
  "project_type": "greenfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "We write tests before the code and keep every existing test green.\n\n- **Methodology**: tdd\n- **Methodology evidence**: The owner chose test-first in the interview (Q4),\n  confirming the practice carried over from the previous project (C3, C4)\n  over the framework default of test-after.\n- **Ordering**: For each requirement, write a failing test first, then write the code that makes it pass, then run the whole suite and keep it green.\n- **Per requirement**: We add or update a test for each requirement that is\n  added or changed. We change an existing test only when its requirement\n  changed. (Q4)\n- **Coverage floor**: At least 80% line coverage. The coverage tool is a new\n  tool and is added only after the owner says yes. (Q5)\n- **Where tests run**: The full suite runs locally as part of the done-check\n  before every merge into `master`. A free CI service is considered at the CI\n  stage. (Q6)\n- **Testability**: Pure logic is kept apart from page code. Randomness is\n  passed in, not created inside the logic, so tests can fix it. This is how the\n  Secret Santa draw gets tested.\n- **Test tooling**: Chosen once the stack is known, and only after the owner\n  says yes."
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Meet an 80% line-coverage floor.",
      "Run the selected tests in CI before merge."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "tdd",
    "runner_step": "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - Red: write the failing tests and record the failing command output.",
      "Data model / database behavior - Green: implement only enough behavior to pass.",
      "Data model / database behavior - Refactor: improve the implementation while tests stay green.",
      "Repository / data access - Red: write the failing tests and record the failing command output.",
      "Repository / data access - Green: implement only enough behavior to pass.",
      "Repository / data access - Refactor: improve the implementation while tests stay green.",
      "Business logic - Red: write the failing tests and record the failing command output.",
      "Business logic - Green: implement only enough behavior to pass.",
      "Business logic - Refactor: improve the implementation while tests stay green.",
      "API / endpoint - Red: write the failing tests and record the failing command output.",
      "API / endpoint - Green: implement only enough behavior to pass.",
      "API / endpoint - Refactor: improve the implementation while tests stay green.",
      "Frontend behavior - Red: write the failing tests and record the failing command output.",
      "Frontend behavior - Green: implement only enough behavior to pass.",
      "Frontend behavior - Refactor: improve the implementation while tests stay green.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:be06fcf6f3f5168d839b4fe83816bb6c9db4f069aca95d0adac71d8a92f089b0",
  "contract_sha256": "sha256:dc48b75edba8663096a32ef3d9993420f7fcf22ca5f461899dd54c66cbfd16aa"
}
```
