# Performance Requirements: U2 Event setup

Inputs: `inception/requirements-analysis/requirements.md` (NFR6), `construction/u2-event-setup/functional-design/functional-spec.md` (W2-W6) and U1's stack (Node.js built-ins, one SQLite file).

## Targets

| ID | Requirement | Measure |
|----|-------------|---------|
| NFR6.1 | With 20 guests and 20 questions, 95% of S2 loads and of each U2 save (expectations, question add/edit/delete, take-part) answer within 1 second, measured at the host | Request-level test: 100 sequential S2 loads and 100 saves on a seeded database; the 95th percentile is under 1 second |
| NFR6.2 | Deleting an event with 20 guests and 20 questions, including compaction, the write-ahead-log checkpoint and the backup copy removal, finishes within 5 seconds | Test with a seeded database and 3 backup copies |
| NFR6.3 | S2 reads the joined names in one query and the questions in one query, no per-guest query | Code review |
| NFR4.1 | The S2 controls meet WCAG 2.1 AA: the question editor, Required/Optional choice, take-part radios and C-04 dialogs work by keyboard with visible focus and labels; "Saving…", "Saved ✓" and refusal messages are announced through a polite live region and never shown by colour alone; a dialog keeps focus inside and returns it to the button that opened it; focus moves to a new question row when it is added | Request-level tests for labels and live regions; by-hand keyboard and screen-reader check |
| NFR5.1 | S2 with 20 names and 20 questions shows without sideways scrolling at 320 pixels wide; long names and question wording wrap | By-hand check in a narrow browser window |

Autosave sends one request per field left, never on each keystroke, so typing produces no load.
