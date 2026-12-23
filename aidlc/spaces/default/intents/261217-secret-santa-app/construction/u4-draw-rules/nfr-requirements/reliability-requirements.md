# Reliability Requirements: U4 Draw rules

Inputs: `inception/requirements-analysis/requirements.md` (NFR7, NFR8, NFR12, NFR13), team practices (Testing Posture), `construction/u4-draw-rules/functional-design/` (BR1.1, BR3.1) and the store as built (write-ahead log with full sync, one immediate-write transaction per change).

## Requirements

| ID | Requirement | Measure |
|----|-------------|---------|
| NFR7.1 | A finished draw (all matches and the drawn status) is in the database file before its answer is sent | Test: draw, stop, start; matches and status are there |
| NFR7.2 | The draw writes every match and the lock in one transaction: a fault part-way leaves no match and the event open, so the organizer can press again | Test: a fault injected after the first match row leaves zero matches and status open; a second draw then succeeds |
| NFR8.1 | The draw adds no new personal data: match rows hold only guest ids and a time (as built); deleting the event still removes them (built by U2) | Code review; U2's delete test covers match rows |
| NFR9.1 | The draw post carries no input beyond the secret; any body is ignored and still under the 64 KB limit | Test: a draw post with unknown form fields behaves as an empty one |
| NFR12.1 | U4 is built test-first; the full suite passes with at least 80% line coverage before the merge into `master` | Done-check command |
| NFR12.2 | Pure logic (the bar state from count and status, the warning text from k, the minimum of 3) lives apart from page code and is tested directly | Code layout; unit tests |
| NFR13.1 | U4 adds no tool, package or service | Code review; `package.json` keeps no dependencies |

## Graceful degradation

Without scripts, Start the draw is a link to the confirmation page and the draw still needs a second, deliberate press (BR2.3). With scripts, a draw post that cannot reach the app leaves the page as it was and the organizer presses again; there is no automatic retry (contract C1), and a repeat is safe (NFR10.1).
