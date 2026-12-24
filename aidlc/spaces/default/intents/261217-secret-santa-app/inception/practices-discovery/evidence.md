# Practices Discovery Evidence

> The lead (aidlc-pipeline-deploy-agent) worked alone; no support agents were
> dispatched (Collaborators: off), so there are no contribution files. The
> owner interview (`practices-discovery-questions.md`, Q1-Q12, summary
> confirmed "Looks correct") is authoritative and overrides every draft
> suggestion.

## What was inspected

| Source | What it showed |
|---|---|
| `aidlc/spaces/default/memory/org.md` | The framework defaults for all five areas: trunk-based on `main`, changes by pull request, test-after, deploy on merge to staging with a manual production gate, follow the formatter/linter config. Offered as the alternative in each question. |
| `aidlc/spaces/default/memory/team.md`, `project.md` | All sections empty. This is a first run, not a re-run. |
| `aidlc/spaces/default/memory/phases/inception.md` | Inception phase rules (testable requirements, traceability). None of them changes a practice choice. |
| `docs/carried-over-decisions.md` | Candidates C1-C9 and D1-D4 from the previous project. The owner said to use them as candidates, not as affirmed facts. |
| `docs/initial-request.md` | A small Secret Santa web app (organizer plus guests), built with AI-DLC and connected to GitHub. The stack is left to AI-DLC. |
| `<record>/aidlc-state.md` | Greenfield, scope `mvp`, depth Standard, test strategy Standard. |
| `.claude/scopes/aidlc-mvp.md` | `skeleton: on`. |
| `<record>/ideation/feasibility/constraint-register.md` | TC1 (runs on the owner's computer), TC2/TC3 (guests use it from their own devices until the party), TC4 (how guests reach it is decided in Inception), TC6 (any tool or library only after the owner says yes), TC7 (the stack is chosen in Inception), OC1 ($0), OC2 (2 weeks), RC2/RC3 (privacy). |
| git: `git branch -a`, `git log --all`, `git remote -v` | A single local branch `master`, tracking `origin/master`. One commit, `b1a7e13`. Remote `origin` on GitHub. No `main` or `develop` branch. |
| Repo root | No `.github/` and no other CI config. No formatter or linter config. No package manifest (no stack yet). |

## Inferences from the repo

- The `master` branch and the GitHub remote already exist, which supported C1/C2.
- There is no CI yet, so the full suite runs locally in the done-check until
  the CI stage considers a free service (confirmed in Q6).
- There is no linter or formatter config, which matched C9 (the owner chose to
  add them later with a yes, Q9).
- There is no hosting setup. Hosting is an Inception decision (TC4).

## Interview decisions

| Q | Area | Answer | Recorded in |
|---|---|---|---|
| Q1 | Way of Working | A: `master` only; short-lived branches merged locally into `master`, then pushed; no pull requests. | team-practices: Way of Working (`Integration branch: master`, `Changes reach main: by direct push`) |
| Q2 | Way of Working | A: merge commit that keeps the branch's own commits (not squash, not fast-forward). | Way of Working (worktree merge strategy `merge`) |
| Q3 | Walking Skeleton | A: yes, build the thin end-to-end slice first. | Walking Skeleton |
| Q4 | Testing Posture | A: test first (TDD); one test per added or changed requirement; suite stays green. | Testing Posture (`Methodology: tdd`, Ordering, Per requirement) |
| Q5 | Testing Posture | A: at least 80% coverage; the coverage tool still needs the owner's yes. | Testing Posture (Coverage floor) |
| Q6 | Testing Posture | B: locally in the done-check now; a free CI service considered at the CI stage. | Testing Posture (Where tests run) |
| Q7 | Deployment | A: restart from `master` after a merge; tag each version run; check the page opens from another device. | Deployment (Release, Health check, Rollback) |
| Q8 | Deployment | A: back up the event data before each restart. | Deployment (Backup) |
| Q9 | Code Style | B: carried-over conventions now; pick a formatter and linter once the stack is known, with the owner's yes. | Code Style |
| Q10 | Hard rules | B: "ask the owner directly about any visible UI issue before an approval point" is a hard rule. | discovered-rules: Mandated |
| Q11 | Hard rules | A, B: the library/framework/tool rule and the plain-text rule become hard rules; C ("never commit directly onto `master`") does not. | discovered-rules: Mandated; Forbidden holds `None.` |
| Q12 | Way of Working | A: done-check rebuilt for this app; full suite plus agreed checks must pass before a merge. | Way of Working |
| Summary | All | "Looks correct". | All four artifacts |

## How each candidate ended up

| # | Candidate (short) | Outcome | Where |
|---|---|---|---|
| C1 | One person; local repo plus a private GitHub copy | Kept as context. | Way of Working |
| C2 | `master` only; short-lived branches merged locally, then push; no PRs; nothing straight onto `master` | Kept (Q1), with merge commits (Q2). "Nothing straight onto `master`" stays a practice, not a hard rule (Q11). | Way of Working |
| C3 | TDD | Kept (Q4). | Testing Posture |
| C4 | One test per added/changed requirement | Kept (Q4). | Testing Posture |
| C5 | Ask before adding a library/framework | Kept as a hard rule, widened to "library, framework or tool" (Q11 A). | discovered-rules Mandated |
| C6 | User-typed text is plain text | Kept as a hard rule (Q11 B). | discovered-rules Mandated |
| C7 | Ask the owner directly about visible issues before a gate | Promoted to a hard rule (Q10 B), so it is no longer repeated as a Way of Working practice. | discovered-rules Mandated |
| C8 | Done-check passes before merging into `master` | Kept, rebuilt for this app (Q12). | Way of Working; Testing Posture |
| C9 | Style conventions; no formatter/linter; pure logic apart, randomness passed in | Conventions kept; formatter and linter to be picked with the stack, with the owner's yes (Q9). | Code Style; Testing Posture |
| D1 | Runnable by double-clicking `index.html`, no server | Not carried over. Conflicts with TC2 (guests on their own devices need shared data). Left to Requirements/Architecture. | evidence only |
| D2 | No deployment or hosting | Not carried over. Guests need a link (TC2, TC3). Replaced by owner-hosted restarts (Q7). | Deployment |
| D3 | Hand-written in-browser test runner, headless Edge | Not carried over. Test tooling waits for the stack and the owner's yes. | Testing Posture |
| D4 | Classic scripts, no ES modules, no build step | Not carried over. Tied to D1 and the stack. | evidence only |

## Differences from org.md defaults (all chosen by the owner)

| Area | Affirmed | org.md default |
|---|---|---|
| Way of Working | `master`, short-lived branches, merge commits, direct push, no PRs | `main`, Bolts squash-merged, changes by pull request |
| Testing Posture | TDD; 80% floor; suite runs locally in the done-check, CI considered later | test-after; `mvp` 80% floor plus CI execution before merge |
| Deployment | Owner restarts from `master` on their own computer, with tag, backup and health check; no staging | Deploy on merge to staging; manual production approval |
| Code Style | Explicit conventions now; formatter/linter picked with the stack | Follow the project's formatter/linter config, checked in CI |

## Open points resolved

| Point | Topic | Resolved by |
|---|---|---|
| P1 | Integration branch and how changes reach it | Q1 |
| P2 | Squash or merge commit | Q2 |
| P3 | Walking skeleton | Q3 |
| P4 | TDD or test-after | Q4 |
| P5 | 80% coverage floor | Q5 |
| P6 | Local done-check vs CI | Q6 |
| P7 | Manual restart from `master` | Q7 |
| P8 | Tag before run, health check from another device | Q7 |
| P9 | Data backup before restart | Q8 |
| P10 | Rebuild the done-check | Q12 |
| P11 | Visible UI issues: practice or hard rule | Q10 |
| P12 | Formatter/linter | Q9 |
| P13 | Single quotes and semicolons | Q9 (kept "where the language has them") |
| P14 | Candidate hard rules word for word | Q10, Q11 |

## Remaining uncertainty

- The stack is undecided (TC7). Until Requirements/Architecture choose it, these
  stay open: the formatter and linter (Q9), the test tooling and the coverage
  tool (Q5), the exact done-check command (Q12), and the data backup method
  (Q8). Each tool still needs the owner's yes.
- Whether a free CI service is set up is decided at the CI stage (Q6).
- How guests reach the owner's computer (TC4) and online accounts beyond GitHub
  (OC4) are still undecided. Both affect the health check and the walking
  skeleton's network path.
- Node.js is not installed on the owner's machine (carried-over note). This is
  context for the stack decision only; nothing here assumes it.
