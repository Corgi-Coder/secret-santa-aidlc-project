# Scalability Requirements: U5 Links and recovery

Inputs: `inception/requirements-analysis/requirements.md` (NFR10), `construction/u5-links-and-recovery/functional-design/rules.md` (BR1.2) and functional-spec.md (edge cases).

## Load

There is one event with at most 20 guests, and one organizer looking up a link now and then. U5 only reads data, so it adds no write load and no new limit.

## Requirements

| ID | Requirement | How it is checked |
|----|-------------|-------------------|
| NFR10.1 | A lookup at the same moment as that guest's withdrawal ends one of two ways: the lookup answers the old link from before the withdrawal, which then opens "This entry was removed", or it answers 404. It never answers a link that opens the removed guest's entry. What makes this hold: the app is one process and handles each request to the end without waiting, so the lookup reads the guest and their live secret with no `await` between the two reads (or in one query), and a withdrawal can only run wholly before or wholly after it (BR1.2) | Code review of the lookup (no `await` between the reads); test: a withdrawal and a lookup sent together, repeated 20 times, as a check of the outcome; afterwards the answered link, if any, resolves to removed |
| NFR10.2 | A lookup at the same moment as the draw answers the same link either way; the link opens the entry before the draw and the match after it. The same no-`await` rule applies | Test: sent together; the link resolves to the same guest |
