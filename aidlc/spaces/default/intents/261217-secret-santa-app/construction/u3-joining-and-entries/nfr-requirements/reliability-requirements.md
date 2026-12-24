# Reliability Requirements: U3 Joining and entries

Inputs: `inception/requirements-analysis/requirements.md` (NFR7, NFR12, NFR13), team practices (Testing Posture, Deployment), `construction/u3-joining-and-entries/functional-design/` (BR2.4, BR3.1, BR3.2, BR4.1) and the store as built (write-ahead log with full sync, one transaction per request).

## Requirements

| ID | Requirement | Measure |
|----|-------------|---------|
| NFR7.1 | Every accepted join, field save, "Save changes" and withdrawal is in the database file before its answer is sent | Test: change, stop, start, read |
| NFR7.2 | A withdrawal removes the answers and the guest, turns the secret into a removed marker and, for the organizer, sets take-part to No, all in one transaction: a fault part-way leaves the entry, its answers, its live link and take-part as they were | Test: a fault injected after the first delete leaves every record in place |
| NFR7.3 | A "Save changes" post saves its passing fields in one transaction: a fault part-way saves none of them and answers `failed` | Test: a fault injected after the first field leaves every field as it was |
| NFR7.4 | Saving an answer to a question the guest has none for yet creates it, and saving again replaces it; a save never leaves two answers for one guest and question | Test: repeated saves of a new question's answer leave one row |
| NFR12.1 | U3 is built test-first; the full suite passes with at least 80% line coverage before the merge into `master` | Done-check command |
| NFR12.2 | Pure logic (the count wording, the per-field rules, picking the known fields of a "Save changes" post) lives apart from request and page code and is tested directly | Code layout; unit tests |
| NFR13.1 | U3 adds no tool, package or service | Code review; `package.json` keeps no dependencies |

## Graceful degradation

With scripts off, S5 saves through "Save changes" and withdraws through the confirmation page (BR2.4, BR3.1), so every guest action works without scripts. A background save that cannot reach the app says "Not saved: something went wrong. Try again." and keeps what was typed (as on S2); no automatic retry (contract C1).
