# Scalability Requirements: U5 Links and recovery

Inputs: `inception/requirements-analysis/requirements.md` (NFR10), `construction/u5-links-and-recovery/functional-design/rules.md` (BR1.2) and functional-spec.md (edge cases). Revised 2026-12-23 after the owner's by-hand check: the numbered link list, the 10-second live update (BR5.1) and the theme (BR6.1).

## Load

There is one event with at most 20 guests, and one organizer looking up a link now and then. U5 only reads data, so it adds no write load and no new limit.

## Requirements

| ID | Requirement | How it is checked |
|----|-------------|-------------------|
| NFR10.1 | A live update at the same moment as a guest's withdrawal shows either the row with the old link (which then opens "This entry was removed") or no row; the next update settles it. S2 is rendered from one synchronous read, so a row never shows a half-removed guest (BR1.4, BR5.1) | Test: withdraw and render S2 in both orders; each S2 shows the guest with a live link or not at all |
| NFR10.2 | A live update at the same moment as the draw shows the open bar or the drawn bar, never a mix; the link list is the same either way (BR5.1) | Test: draw and render S2 in both orders |
