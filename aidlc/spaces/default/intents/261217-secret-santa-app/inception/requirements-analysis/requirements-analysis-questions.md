# Requirements Analysis — Questions

Context: the request (`docs/initial-request.md`), the intent statement, scope document, constraint register, rough mockups (screens S1-S7, answers Q1-Q9) and the affirmed team practices. Most edge cases are settled with sensible defaults written into `requirements.md` as requirements or assumptions you can correct; these questions cover only what depends on your own choices.

## Q1. [Product owner] How many people must take part before the draw can start?

With 2 people, each would know who has the other.

A. At least 3
B. At least 2
C. At least 4
D. Not yet defined
X. Other (please specify)

[Answer]: D

## Q2. [Product owner] What happens if the organizer loses the organizer link?

Only the organizer link opens the organizer page, and no one else can re-share it.

A. The organizer page can also be opened from the owner's own computer (the one hosting the app), which can show the organizer link again
B. Lost is lost: the organizer page warns clearly at creation and helps save the link; the event cannot be managed without it
C. The organizer sets a recovery password when creating the event, which can show the organizer link again
D. Not yet defined
X. Other (please specify)

[Answer]: D

## Q3. [Product owner] What should be asked of guests besides their name and answers?

The request mentions names and emails, but the app sends no emails.

A. Name and email, both required (email helps the organizer tell people apart and contact them outside the app)
B. Name required, email optional
C. Name only; no email
D. Not yet defined
X. Other (please specify)

[Answer]: D

## Q4. [Product owner] Can the same person join twice?

A. No: a second join with the same email is refused with a message pointing to their personal link (or the organizer, if it is lost)
B. Yes: joins are never checked for duplicates
C. Not yet defined
X. Other (please specify)

[Answer]: C

## Q5. [Product owner] Can the organizer change the questions after guests have answered them?

A. Yes, until the draw: editing a question keeps the answers given; deleting one removes its answers; a new required question is shown to guests who already joined as unanswered
B. No: the questions lock as soon as the first guest joins
C. Yes, until the draw, but any change clears that question's answers
D. Not yet defined
X. Other (please specify)

[Answer]: D

## Q6. [Product owner] How many people should one event support?

A. Up to 20
B. Up to 50
C. Up to 100
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q7. [Product owner] What happens to the event's data after the party?

It holds names, emails and answers.

A. The organizer can delete the whole event from the organizer page; until then it is kept
B. It is deleted automatically a set time after the draw (for example 30 days)
C. It is kept; the owner deletes it by hand if wanted
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q8. [Product owner] Q1-Q4 were left open, but each changes what gets built and tested. How should they be settled?

Recommended defaults: Q1 at least 3 people; Q2 the organizer page can also be opened from the owner's own computer, which can show the organizer link again; Q3 name and email both required; Q4 a second join with the same email is refused.

A. Use the recommended defaults, written as assumptions I can change at the approval point
B. Leave them open; the requirements list them as open questions for later stages
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Minimum for the draw (Q1, Q8): at least 3 people; assumption you can change.
- Lost organizer link (Q2, Q8): the organizer page can also be opened from the owner's own computer (the one hosting the app), which can show the organizer link again; assumption you can change.
- Guest details (Q3, Q8): name and email are both required, plus answers to the required questions; assumption you can change.
- Joining twice (Q4, Q8): a second join with the same email is refused with a message pointing to the personal link or the organizer; assumption you can change.
- Changing questions (Q5): left open; I'll treat it the same way as Q1-Q4 and write the recommended default as an assumption you can change: until the draw, editing a question keeps its answers, deleting one removes its answers, and a new required question shows as unanswered for guests already in.
- Event size (Q6): up to 20 people per event.
- After the party (Q7): the organizer can delete the whole event from the organizer page; until then it is kept.
- Carried into the requirements from earlier stages: the organizer can see a guest's match only by opening that guest's link to re-share it (rough mockups Q9), so the intent's secrecy metric is updated to match; one event at a time; nothing changes after the draw; no emails; WCAG 2.1 AA; computers first, also phones; the three ALWAYS rules from Practices Discovery.

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
