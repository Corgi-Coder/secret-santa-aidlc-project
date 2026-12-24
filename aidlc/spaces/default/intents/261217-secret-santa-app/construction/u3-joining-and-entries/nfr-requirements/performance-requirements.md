# Performance Requirements: U3 Joining and entries

Inputs: `inception/requirements-analysis/requirements.md` (NFR4, NFR5, NFR6), `construction/u3-joining-and-entries/functional-design/functional-spec.md` (W1-W7) and the stack U1 chose (Node.js built-ins, one SQLite file).

## Targets

| ID | Requirement | Measure |
|----|-------------|---------|
| NFR6.1 | With 19 guests joined and 20 questions, 95% of S3 loads, S5 loads, field saves, "Save changes" posts, joins and withdrawals answer within 1 second, measured at the host | Request-level test: 100 sequential requests of each kind on a seeded database; the 95th percentile is under 1 second |
| NFR6.2 | S3 reads the count in one query; S5 reads the guest, their answers and the questions with one query each, no per-question query | Code review |
| NFR4.1 | S3, S5, the withdraw confirmation page and S7b meet WCAG 2.1 AA: every field has a visible label; "Saving…", "Saved ✓", "Not saved: …" and "Needs an answer" are text announced through a polite live region and never shown by colour alone; the C-04 withdraw dialog keeps focus inside, Cancel is focused first, and focus returns to the Withdraw button on Cancel; the "Save changes" error summary is focused and links to each refused field; pages work at 200% zoom | Request-level tests for labels, live regions and the summary links; by-hand keyboard and screen-reader check |
| NFR5.1 | S3, S5, the withdraw confirmation page and S7b show without sideways scrolling at 320 pixels wide; long names, emails, answers and question wording wrap | By-hand check in a narrow browser window |

Autosave sends one request per field left, never on each keystroke, so typing produces no load.
