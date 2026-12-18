# Intent Capture & Framing — Questions

## Sources

- [desc] Initial description: "Build the Secret Santa web app described in docs/initial-request.md. Use docs/carried-over-decisions.md as candidate practices from wheelname-aidlc-project, and choose the stack during Inception."
- [scope] Workflow-selected scope: `mvp`.

## Q1. [Product owner] What problem should the app solve first?

The request (docs/initial-request.md) describes Omar organizing a Secret Santa at a party where not everyone wants to take part. Which problem matters most?

A. Running the draw by hand (names in a hat, group chats) is clumsy and easily reveals who has whom
B. Guests do not know what their recipient would like, so gift ideas get lost
C. Both A and B equally
D. Not yet defined
X. Other (please specify)

[Answer]: X. We want to ensure everyone recieves a gift that is tailored to their preferences, and we don't know who is going to be interested in advance.  This allows people time to think of gift ideas in advance for people that might not see each other prior to the day of the actual event.

## Q2. [Product owner] Who is the app for?

This decides how widely the first version needs to work.

A. The owner's own parties only (friends and family invited by the owner)
B. Any organizer who finds the app, for their own party
C. Workplace or office teams
D. Not yet defined
X. Other (please specify)

[Answer]: B

## Q3. [Product owner] How will we know the first version works? (select all that apply)

A. Every guest who opted in can see who they are buying for, without the organizer telling them
B. The draw never assigns anyone to themselves, and every participant receives exactly one gift giver
C. An organizer can set up an event (guests, gift rules, questions) and start the draw in one sitting, without help
D. Not yet defined
X. Other (please specify)

[Answer]: A, B, C

## Q4. [Product owner] Why build it now?

A. A real party with a Secret Santa is coming up this season
B. It is a practice project for working with AI-DLC (following wheelname-aidlc-project)
C. Both A and B
D. Not applicable
X. Other (please specify)

[Answer]: C

## Q5. [Product owner] Who decides what goes in, and who else has a say?

Omar the Organizer and Sally Santa are the request's personas; this asks about real people.

A. The owner alone decides; Omar and Sally are imagined users, not real people to consult
B. The owner decides; a real organizer or guests will try it and give feedback
C. The owner decides together with someone else (please name them)
D. Not identified
X. Other (please specify)

[Answer]: A

## Q6. [Product owner] Who may know who is giving to whom?

A Secret Santa only works while the matches stay secret, so this shapes the whole product.

A. Only each giver sees their own recipient; the organizer cannot see the full list either
B. Each giver sees their own recipient, and the organizer can also see the full list
C. Each giver sees their own recipient; the organizer can see the full list only if they deliberately choose to reveal it
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q7. [Product owner] Do you need updates or reports while the work is under way?

A. None beyond the approval points in this chat
B. Progress visible on GitHub (commits pushed as work is finished)
C. Both A and B
D. Not applicable
X. Other (please specify)

[Answer]: A

## Q8. [Product owner] What should this first version leave out? (select all that apply)

The workflow-selected scope is `mvp`; this asks what the product itself should not do yet.

A. Sending emails or other notifications (guests visit the event page themselves)
B. Rules about who cannot draw whom (for example couples or housemates)
C. More than one event at a time, or keeping past years' events
D. None: nothing beyond what the request already describes
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Problem (Q1): gifts should be tailored to each recipient's preferences; who will take part is not known in advance, and guests need time to think of gift ideas for people they may not see before the event. The recipient's satisfaction is not measured; what matters is that the giver can see the answers their recipient gave to the host's questions (see the feedback below).
- Audience (Q2): any organizer who finds the app, for their own party.
- Success (Q3): opted-in guests see who they are buying for without the organizer telling them; the draw never assigns anyone to themselves and everyone gets exactly one giver; an organizer can set up an event and start the draw in one sitting, without help.
- Why now (Q4): a real party is coming up this season, and it is also an AI-DLC practice project.
- Decisions (Q5): the owner alone decides; Omar and Sally are imagined users.
- Secrecy (Q6): only each giver sees their own recipient; the organizer cannot see the full list either.
- Updates (Q7): none beyond the approval points in this chat.
- Left out of the first version (Q8): sending emails or other notifications.
- Gift-ideas metric (Q9): success also means every opted-in guest's answers to the organizer's questions are visible to their giver once the draw starts.

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct

## Q9. [Product owner] Should success also measure that gift ideas reach the giver?

Asked after the first review: no success metric covered guests' answers to the organizer's questions reaching the person buying for them.

A. Yes: every opted-in guest's answers to the organizer's questions are visible to their giver once the draw starts
B. No: the current metrics are enough
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Requested Changes Feedback

What should change?

[Answer]: Q1, we don't need to measure the gift receivers satisfaction.  We only need to ensure the person buying the gift can see the answers to the questions that were asked by the host for the person they're buying for.
