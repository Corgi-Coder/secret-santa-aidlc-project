# Intent Statement: Secret Santa Web App

## Problem Statement

The owner wants a web app that helps people run a Secret Santa exchange, as described in `docs/initial-request.md`. [desc]

Everyone taking part should receive a gift that suits their preferences. [Q1]

Who will take part is not known in advance, so people need a way to join as the event comes together. [Q1]

Guests may not see their recipient before the day of the event, so they need time beforehand to think of gift ideas for that person. [Q1]

The exchange only works while the matches stay secret: each giver sees only their own recipient, and the organizer cannot see the full list either. [Q6]

## Target Customer

| Who | How they benefit | Source |
|-----|------------------|--------|
| Organizers: any organizer who finds the app, for their own party | Can set up an event and start the draw in one sitting, without help | [Q2] [Q3] |
| Guests who opt in | See who they are buying for without the organizer telling them, early enough to plan a gift that suits that person | [Q1] [Q3] |

## Success Metrics

| Metric | Target | Source |
|--------|--------|--------|
| Opted-in guests who can see their own recipient without the organizer relaying it | 100% of opted-in guests | [Q3] |
| Participants assigned to themselves by the draw | 0 | [Q3] |
| Participants with exactly one gift giver after the draw | 100% of participants | [Q3] |
| Organizer can set up an event (guests, gift rules, questions) and start the draw | In one sitting, without help | [Q3] |
| People other than the giver who can see a given match, the organizer included | 0 | [Q6] |
| Opted-in guests whose answers to the organizer's questions are visible to their giver once the draw starts | 100% of opted-in guests | [Q9] |

## Initiative Trigger

A real party with a Secret Santa is coming up this season. [Q4]

The work is also a practice project for building with AI-DLC, following `wheelname-aidlc-project`. [Q4]

## Initial Scope Signal

- Workflow-selected scope: `mvp` (workflow-selected). [scope]
- User-confirmed product boundary: the first version does not send emails or other notifications; guests visit the event page themselves. [Q8]
- The technology stack is to be chosen during Inception, not here. [desc]

## Assumptions & Open Questions

None.
