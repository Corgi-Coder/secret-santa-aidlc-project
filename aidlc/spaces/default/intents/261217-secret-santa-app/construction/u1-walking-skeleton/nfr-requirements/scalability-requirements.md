# Scalability Requirements: U1 Walking skeleton

Inputs: `inception/requirements-analysis/requirements.md` (NFR10, FR1.3, FR3.5), `tech-stack-decisions.md`.

## Load

One event, at most 20 guests and 20 questions, a handful of people using it at once. No growth is planned: the app is deleted after the party. One process on one computer is enough; no scaling out.

## Simultaneous actions

| ID | Requirement | Measure |
|----|-------------|---------|
| NFR10.1 | Every request that changes data runs in one SQLite transaction started with an immediate write lock, so writers queue one after another and each reads the state the previous one left (BR1.3, BR3.4, BR4.3) | Test: 10 joins sent at once with different emails give 10 guests; the same join sent twice at once gives 1 guest and one refusal |
| NFR10.2 | A writer waiting for the lock waits up to 5 seconds, then answers `failed` and changes nothing | Test with the lock held by a second database connection or process, so the wait is real |
| NFR10.3 | The draw and a join at the same moment end with either the guest in the draw or the join refused as closed (U1 builds the transaction; U4 owns the AC4.5.2 test) | Test: a join and a draw at once, repeated 20 times, never leave a guest without a match |
| NFR10.4 | Forms follow Post/Redirect/Get and disable their button while waiting, so a reload never repeats an action (BR5.2) | Request test on the redirect |
