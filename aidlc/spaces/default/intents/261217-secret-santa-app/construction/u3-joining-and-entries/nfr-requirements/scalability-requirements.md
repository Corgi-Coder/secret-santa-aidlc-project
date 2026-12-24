# Scalability Requirements: U3 Joining and entries

Inputs: `inception/requirements-analysis/requirements.md` (FR3.5, NFR6, NFR10), `construction/u3-joining-and-entries/functional-design/rules.md` (BR1.3, BR4.1).

The app serves one event of at most 20 people on the owner's computer; nothing in U3 needs to grow past that. NFR6.3 sits here because it is a load target; the other speed, accessibility and device rows (NFR6.1, NFR6.2, NFR4.1, NFR5.1) are in `performance-requirements.md`.

| ID | Requirement | Measure |
|----|-------------|---------|
| NFR10.1 | Two joins at once with 19 already joined end with exactly 20 guests: one added, the other refused full (BR1.3, BR4.1) | Test: two joins sent together; count and outcomes checked |
| NFR10.2 | Two joins at once with the same email, in any case or spacing, end with one guest: one added, the other refused email-taken; the same holds for two guests saving the same new email (BR1.2, BR2.3, BR4.1) | Test |
| NFR10.3 | A field save, a "Save changes" post or a join that arrives together with the draw either finishes before the draw or is refused drawn; nothing changes after the event is drawn | Test: the draw and the change sent together, repeated; afterwards the stored entry equals the one the match page shows |
| NFR10.4 | Withdraw pressed twice, or a save in another tab after withdrawing, leaves one removed marker and no guest: the second withdraw redirects to S7b and the save answers `not-found` (BR3.3) | Test |
| NFR6.3 | 20 guests each saving one field at the same moment all finish within 5 seconds with no request failing | Test: 20 saves sent together on a seeded database |

Each change runs inside one transaction that takes the write lock before it reads (as built), so these hold without any extra queue or lock.
