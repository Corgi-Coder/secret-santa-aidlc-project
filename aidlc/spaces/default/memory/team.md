# Team-Level Rules

> This team's affirmed practices and corrections. Loaded after `org.md` as
> strict-additive guidance.
> Populated by the practices-discovery affirmation gate. Edit at the gate,
> not directly.

## Way of Working

We are a one-person team. The owner builds and decides alone. The git
repository lives on the owner's computer, and GitHub (`origin`) holds a private
copy.

`master` is our only long-lived branch. We have no `main`, `develop` or release
branches. Each piece of work goes on its own short-lived branch, made from an
up-to-date `master`. When the work is done, we merge it locally into `master`
with a merge commit that keeps the branch's own commits, then push `master` to
GitHub. We do not use pull requests. We do not commit directly onto `master`;
this is how we work, not a hard rule.

For the Construction worktrees AI-DLC creates, this means: base branch
`master`, merge target `master`, merge strategy `merge` (a no-fast-forward
merge commit, not a squash).

Work counts as done only when the done-check passes before the merge into
`master`. The done-check is rebuilt for this app: the full test suite plus the
agreed checks, including any by-hand checks a person has to carry out, must
pass before a merge. Its exact command is set once the stack is chosen.

- **Integration branch**: master
- **Changes reach main**: by direct push

## Walking Skeleton

We always build a thin end-to-end slice first for this project. It runs the
whole way through: the organizer sets up the event, a guest joins, the draw
runs, and a guest sees their match, with the guest reaching the owner's
computer from their own device. It proves the pieces connect before the
remaining features go in. The owner approves the slice after watching it pass
the project's verification command, which is chosen in Construction.

## Testing Posture

We write tests before the code and keep every existing test green.

- **Methodology**: tdd
- **Methodology evidence**: The owner chose test-first in the interview (Q4),
  confirming the practice carried over from the previous project (C3, C4)
  over the framework default of test-after.
- **Ordering**: For each requirement, write a failing test first, then write the code that makes it pass, then run the whole suite and keep it green.
- **Per requirement**: We add or update a test for each requirement that is
  added or changed. We change an existing test only when its requirement
  changed. (Q4)
- **Coverage floor**: At least 80% line coverage. The coverage tool is a new
  tool and is added only after the owner says yes. (Q5)
- **Where tests run**: The full suite runs locally as part of the done-check
  before every merge into `master`. A free CI service is considered at the CI
  stage. (Q6)
- **Testability**: Pure logic is kept apart from page code. Randomness is
  passed in, not created inside the logic, so tests can fix it. This is how the
  Secret Santa draw gets tested.
- **Test tooling**: Chosen once the stack is known, and only after the owner
  says yes.

## Guard Policy

<!-- Affirmed by the team. Mode: strict, relaxed, or off. Strict here holds for every intent, whatever one person asks in chat; relaxed or off here applies to every intent whose policy came from its scope, unless project.md or the person sets another; changing this line changes it. A section under the retired Change Control heading, written by an earlier release, is still read. -->

## Deployment

The app runs on the owner's own computer. Guests use it from their own devices,
from opt-in until the party. Nothing deploys automatically, and only free
options are used. How guests reach the owner's computer is decided in Inception.

- **Release**: After work has passed the done-check and been merged into
  `master`, the owner starts or restarts the app from `master`. Before each
  restart, the owner tags the `master` commit that is about to run, so the
  running version is always known. (Q7)
- **Backup**: Before each restart, the owner backs up the event data (people,
  answers, the draw). The backup method is chosen with the stack. (Q8)
- **Health check**: After every start, the owner opens the event page from a
  device that is not the host computer and confirms it loads. (Q7)
- **Rollback**: Stop the app, check out the previously tagged commit, restore
  the matching data backup if needed, and start it again. Then repeat the
  health check.

## Code Style

We follow these conventions now, and pick a formatter and linter once the stack
is known, only after the owner says yes. (Q9)

- Indent with 2 spaces. Use LF line endings.
- Single quotes and semicolons, wherever the chosen language has them.
- Names: camelCase for variables and functions, UPPER_SNAKE for constants,
  kebab-case for CSS classes and `data-testid` values.
- Put requirement IDs (for example `FR5.1`) in a comment next to the code that
  satisfies them.
- Keep pure logic apart from page code, with randomness passed in.
## Forbidden

<!-- Team-specific forbidden patterns -->

## Mandated

<!-- Team-specific mandates -->

## Corrections

<!-- Self-learning loop appends here. -->
