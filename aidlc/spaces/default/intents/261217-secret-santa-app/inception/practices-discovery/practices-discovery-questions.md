# Practices Discovery — Questions

Context: greenfield project. The suggested answers come from the candidates in `docs/carried-over-decisions.md` (C1-C9), with the framework defaults as alternatives. The draft is in `team-practices.md`, `discovered-rules.md` and `evidence.md` (open points P1-P14).

## Q1. [Way of working] Which branch does finished work land on, and how?

A. `master` only: each piece of work on a short-lived branch, merged locally into `master`, then pushed; no pull requests (carried over, C2)
B. `main`, with changes arriving by pull request (framework default)
C. `master`, with changes arriving by pull request
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q2. [Way of working] When a short-lived branch is merged into the main branch, how should history look?

A. A merge commit that keeps the branch's own commits
B. Squash: the branch becomes one commit
C. Fast-forward: the branch's commits are replayed onto the main branch with no merge commit
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q3. [Walking skeleton] Build a thin end-to-end slice first? A walking skeleton is a minimal version that runs the whole way through, built first to prove the pieces connect before the real features go in.

Here the slice would be: organizer setup, a guest joins, the draw, a guest sees their match, including a guest reaching the owner's computer from their own device.

A. Yes, build the thin slice first
B. No, build the features one by one
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q4. [Testing] How are tests written?

A. Test first (TDD): for each requirement, a failing test first, then the code that makes it pass, then the whole suite stays green (carried over, C3/C4)
B. Test after: write each part, then its tests (framework default)
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q5. [Testing] Should there be a minimum test coverage (share of code run by tests)?

A. Yes, at least 80% (a coverage tool would still need your yes)
B. No number; one test per requirement is the bar
C. Decide once the stack is chosen
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q6. [Testing] Where do the tests run before a merge?

A. Locally, as part of the done-check; no CI
B. Locally now, and a free CI service is considered later in the CI stage
C. A CI service must pass before every merge
D. Not yet defined
X. Other (please specify)

[Answer]: B

## Q7. [Deployment] How does a new version reach the guests?

The app runs on your own computer.

A. After a merge, you start or restart the app from `master`; each version run is tagged so you can roll back, and you check the page opens from another device
B. After a merge, you start or restart the app from `master`; no tags or device check
C. It restarts automatically after each merge
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q8. [Deployment] Back up the event data before each restart?

A. Yes
B. No
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q9. [Code style] Formatter, linter and style conventions?

A. No formatter or linter for now; follow the carried-over conventions (2-space indent, LF, single quotes and semicolons where the language has them, camelCase, UPPER_SNAKE constants, kebab-case CSS classes and test IDs, requirement IDs in comments, pure logic apart from page code) (C9)
B. Same conventions, and pick a formatter and linter once the stack is known (with your yes)
C. Use the chosen language's usual formatter and linter (framework default)
D. Not yet defined
X. Other (please specify)

[Answer]: B

## Q10. [Way of working] "Before a gate, ask the owner directly about any visible UI issue" (C7): how strong should this be?

A. A team practice
B. A hard rule (ALWAYS)
C. Drop it
D. Not yet defined
X. Other (please specify)

[Answer]: B

## Q11. [Hard rules] Which of these become hard rules? (choose any)

A. ALWAYS ask the project owner before adding any library, framework or tool, and add it only after a yes (C5)
B. ALWAYS treat text typed by a user as plain text, never as HTML, code or part of a CSS selector (C6)
C. NEVER commit directly onto the main branch; every piece of work goes on a short-lived branch (C2)
D. None of them
X. Other (please specify)

[Answer]: A, B

## Q12. [Way of working] Keep the "done-check" (a check that must pass before merging) from the wheel-name project?

A. Yes, rebuilt for this app: full test suite plus the agreed checks must pass before a merge (C8)
B. No done-check
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Branches (Q1, Q2): `master` is the only long-lived branch; each piece of work goes on a short-lived branch, is merged locally into `master` with a merge commit (keeping the branch's commits), then pushed; no pull requests. Not committing directly onto `master` is a practice, not a hard rule (Q11).
- Thin slice first (Q3): yes, a walking skeleton (organizer setup, a guest joins, the draw, a guest sees their match, reached from a guest's own device) is built before the full features.
- Tests (Q4, Q5, Q6): test first (TDD), one test per added or changed requirement, at least 80% coverage (the coverage tool still needs your yes); tests run locally in the done-check now, and a free CI service is considered at the CI stage.
- Deployment (Q7, Q8): after a merge you restart the app from `master` on your computer, tag each version so you can roll back, check the page opens from another device, and back up the event data before each restart.
- Code style (Q9): 2-space indent, LF, single quotes and semicolons where the language has them, camelCase, UPPER_SNAKE constants, kebab-case CSS classes and test IDs, requirement IDs in comments, pure logic apart from page code with randomness passed in; a formatter and linter are picked once the stack is known, with your yes.
- Done-check (Q12): rebuilt for this app; the full test suite and the agreed checks must pass before a merge.
- Hard rules (Q10, Q11): ALWAYS ask you before adding any library, framework or tool, and add it only after a yes; ALWAYS treat text typed by a user as plain text, never HTML, code or a CSS selector; ALWAYS ask you directly about any visible UI issue before an approval point.

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
