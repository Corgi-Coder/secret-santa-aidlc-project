# User Stories — Plan and Questions

Context: `inception/requirements-analysis/requirements.md` (FR1-FR8, NFR1-NFR13) and the team practices (`inception/practices-discovery/team-practices.md`). Stories use the format "As a [persona], I want [goal], so that [benefit]", meet INVEST, and carry Given/When/Then acceptance criteria with IDs `US{group}.{seq}` and `AC{group}.{seq}.{n}`. Each story gets a MoSCoW priority; the final first-version boundary is set in Delivery Planning.

## Q1. [Product manager] How should the stories be grouped?

A. By the journey: set up the event, join, manage my entry, run the draw, see my match, recover links
B. By persona: organizer stories, then guest stories
C. By requirement area, one group per FR1-FR8
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q2. [Product manager] How small should a story be?

A. Small: roughly one story per sub-requirement (about 25 stories), each a day or less of work
B. Medium: one story per user goal, with several sub-requirements in its acceptance criteria (about 12-15 stories)
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q3. [Product manager] Which personas should the stories use?

A. Omar the Organizer and Sally Santa, from the request
B. Omar and Sally, plus the owner as host (runs the app on their computer and can show the organizer link again)
C. Omar and Sally, plus the owner as host, plus Omar as a participant (the organizer who also takes part)
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q4. [Product manager] Which stories are Must Have?

A. Every in-scope requirement is Must Have
B. The core journey (set up, join, edit or withdraw, draw, see match) is Must Have; deleting the event, re-sharing lost links and showing the organizer link again are Should Have
C. Not yet defined
X. Other (please specify)

[Answer]: B

## Consolidated Summary Confirmation

- Grouping (Q1): by the journey: set up the event, join, manage my entry, run the draw, see my match, recover links.
- Size (Q2): small stories, about one per sub-requirement (around 25), each a day or less of work.
- Personas (Q3): Omar the Organizer and Sally Santa only; Omar's stories cover opening the organizer page from the hosting computer and taking part himself.
- Priority (Q4): the core journey (set up, join, edit or withdraw, draw, see match) is Must Have; deleting the event, re-sharing lost links and showing the organizer link again are Should Have.
- Non-functional requirements (secrecy, plain text, accessibility, devices, limits) appear as acceptance criteria on the stories they affect; those with no single story (speed, restarts, logging, cost, test-first) are traced to later stages.

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
