# Scalability Design: U2 Event setup

Inputs: `construction/u2-event-setup/nfr-requirements/scalability-requirements.md` (NFR9.2, NFR10.1-NFR10.4), `functional-design/functional-spec.md` (Edge Cases) and U1's scalability design (one process, one connection, `BEGIN IMMEDIATE`, 5-second busy wait).

## Approach

Nothing scales out: one process, one connection, at most 20 questions and a party-sized guest list. The only concern is simultaneous requests, which the store's write lock puts in a line.

| Case | Design | ID |
|------|--------|----|
| Two adds at 19 questions | Count and insert run in the same `BEGIN IMMEDIATE` transaction; the second sees 20 and is refused with the limit message | NFR9.2 |
| A save racing the draw | Each save checks the drawn status inside its transaction; the draw locks the event inside its own; whichever takes the lock first wins, the other sees the result | NFR10.1 |
| Edit racing delete of the same question | The edit's transaction finds no question and answers `not-found`; the script reloads the page | NFR10.1 |
| Two deletes | The second finds no event, so its secret no longer resolves: S7a | NFR10.2 |
| Two organizer-mode joins | The second finds an organizer Guest inside its transaction and redirects to S2; U1's email-key uniqueness is a second guard | NFR10.3 |
| Same value saved twice | Saves write the whole value; repeating gives the same row. The script also keeps one save in flight per field and queues the next | NFR10.4 |
| Two tabs editing one field | Last save wins, whole value; documented, no merge | NFR10.1 |

## Capacity

Bounded data: 20 questions, 2,000 characters of expectations; guests limited by U3's rule. The 5-second busy wait is never reached by U2's short transactions; compaction runs outside a transaction and holds the database only for its own short run.
