# Scalability Requirements: U4 Draw rules

Inputs: `inception/requirements-analysis/requirements.md` (FR5.6, NFR10), `construction/u4-draw-rules/functional-design/rules.md` (BR3.1, BR3.2).

The draw happens once for at most 20 people; nothing in U4 needs to grow. These rows cover simultaneous actions (NFR10, U4's share).

The app is one process, and each change runs as one synchronous `BEGIN IMMEDIATE` transaction, so requests "sent together" are in fact serialised by the event loop and never contend for the lock inside one process. The tests below therefore check the outcome of both orders (draw first, then the other action; the other action first, then the draw) rather than relying on timing; U1's tests already cover a second database connection waiting on the write lock (busy_timeout).

| ID | Requirement | Measure |
|----|-------------|---------|
| NFR10.1 | Two draw posts at once end with exactly one set of matches (one row per guest), one answer 303 and the other 409 already-drawn (BR3.1, AC4.5.1) | Test: two posts sent together, repeated 20 times on fresh databases |
| NFR10.2 | A join and a draw sent together end with every guest matched: either the joiner has a match, or the join was refused closed and they are not a guest (BR3.2, AC4.5.2) | Test: sent together, repeated 20 times; after each, guest count equals match count |
| NFR10.3 | A withdrawal and a draw sent together end consistently: either the guest is gone and unmatched, or the withdrawal was refused drawn and the guest is matched; with 3 people a withdrawal first leaves 2 and the draw is refused too-few | Test: sent together, repeated; guest count equals match count or no matches |
