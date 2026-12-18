# Rough Mockups — Questions

Context: the approved intent statement (`ideation/intent-capture/intent-statement.md`), scope document and intent backlog (`ideation/scope-definition/`). In scope: event setup (PU1), guest opt-in with own-entry edits (PU2), the draw (PU3), match reveal (PU4), outside access (PU5). No accounts, no emails, and no one but the giver sees a match.

## Q1. [Product owner] How does a guest get back to their own entry and, later, their match?

Guests return to edit their entry before the draw and to see their match after it. There are no accounts and no emails, and other guests must not be able to open someone else's page.

A. A personal link shown once after opting in, which the guest saves (bookmark or screenshot)
B. The guest types their name plus a short secret word they chose when opting in
C. Both: the personal link, with name plus secret word as a fallback if the link is lost
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q2. [Product owner] How does the organizer get to the organizer screens?

Only the organizer may change the event's expectations and questions, and start the draw.

A. A private organizer link created with the event, which the organizer keeps
B. An organizer password chosen when creating the event
C. The organizer screens open only on the owner's own computer
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q3. [Product owner] What does the event page show a guest before they opt in?

A. Event name, gift expectations and how many people have opted in (no names)
B. Event name, gift expectations and the names of everyone who has opted in
C. Only the event name and the opt-in form
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q4. [Product owner] What does the organizer see before starting the draw?

The organizer cannot add, edit or remove guests in this version, and never sees any match.

A. The names of opted-in guests and the total, with the Start draw button
B. Only the total number of opted-in guests, with the Start draw button
C. Names and each guest's answers
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q5. [Designer] Which devices matter most?

Guests use their own phones or computers.

A. Phones first, and it also works well on computers
B. Computers first, and it also works on phones
C. Both equally
D. Not yet defined
X. Other (please specify)

[Answer]: B

## Q6. [Designer] What look should the app have?

There are no existing brand guidelines or design system for this project.

A. Simple and festive (holiday colours, light decoration)
B. Plain and neutral, no theme
C. No preference
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q7. [Designer] What accessibility level should the screens meet?

A. WCAG 2.1 AA: full keyboard use, screen reader labels, readable contrast, works when zoomed
B. Basic: readable text and keyboard use, no formal target
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q8. [Product owner] What happens if a guest loses their personal link?

Follow-up to Q1: the personal link is the only way back, there are no emails, and after the draw nothing can change. If the organizer could look up a guest's link, the organizer could open it and see that guest's match.

A. Lost is lost: the confirmation screen warns clearly and offers easy ways to save the link (copy, bookmark)
B. The organizer can look up and re-share a guest's link, accepting that the organizer could then see that guest's match
C. Not yet defined
X. Other (please specify)

[Answer]: B

## Q9. [Product owner] Q8 conflicts with the approved intent: which should win?

The intent statement says only each giver sees their own recipient, and its success metric is that 0 people other than the giver can see a match, the organizer included. Letting the organizer look up and re-share a guest's link (Q8) means the organizer could open it and see that guest's match.

A. Keep re-sharing; relax the intent: the organizer may see a match only by opening a specific guest's link to re-share it (never the full list in one place)
B. Keep the intent: lost is lost, and the confirmation screen warns clearly and helps save the link
C. Keep re-sharing, but the re-shared link opens only after the guest proves who they are (for example a secret word chosen at opt-in), so the organizer cannot open it
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Guest return (Q1): a personal link shown once after opting in, which the guest saves.
- Organizer access (Q2): a private organizer link created with the event.
- Event page before opt-in (Q3): event name, gift expectations and how many people have opted in (no names).
- Organizer before the draw (Q4): names of opted-in guests and the total, with the Start draw button.
- Devices (Q5): computers first; also works on phones.
- Look (Q6): simple and festive (holiday colours, light decoration).
- Accessibility (Q7): WCAG 2.1 AA.
- Lost links (Q8, Q9): the organizer can look up and re-share a guest's personal link. This relaxes the approved intent: the organizer may see a match, but only by opening one guest's link to re-share it, never the full list in one place.

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
