# Scalability Requirements: U2 Event setup

Inputs: `inception/requirements-analysis/requirements.md` (NFR6, NFR9, NFR10), `construction/u2-event-setup/functional-design/` and U1's stack.

## Load

One event, one organizer, at most 20 questions and a small group of guests (sized for 20, NFR6). The organizer may have S2 open in two tabs or on two devices. Nothing scales out: the app is one process on the owner's computer.

| ID | Requirement | Measure |
|----|-------------|---------|
| NFR9.2 | The question count never exceeds 20, even when two adds arrive at once: the count check and the insert run in the same write transaction | Test: two adds racing at 19 questions leave 20 and one `not-allowed` answer |
| NFR10.1 | Two U2 changes at the same moment end as if run one after the other (each in one immediate-write transaction, ADR-005): a save racing the draw is either stored before the lock or refused `drawn`; a question edit racing its delete is refused `not-found` | Tests with interleaved requests |
| NFR10.2 | Two delete posts at once remove the event once; the second gets S7a | Test |
| NFR10.3 | Two organizer-mode joins at once create one organizer Guest; the second goes back to S2 | Test |
| NFR10.4 | Saving the same value twice (a double blur, a retried save) leaves the same state | Test |

## Data growth

Bounded: at most 20 questions of 200 characters, 2,000 characters of expectations. Deleting the event returns the store to empty.
