# Scope Definition — Questions

Context: the approved intent statement (`ideation/intent-capture/intent-statement.md`), feasibility assessment and constraint register (`ideation/feasibility/`). The request (`docs/initial-request.md`) names these capabilities:

- C1. The organizer creates the Secret Santa event
- C2. The organizer adds, edits and removes guests' names and emails
- C3. The organizer writes gift expectations as plain text (for example amount to spend, no gag gifts)
- C4. The organizer writes questions that guests answer to help their Secret Santa
- C5. Guests opt in from the event page: add their own name and answer the questions
- C6. The organizer starts the draw, which gives each participant someone else to buy for
- C7. After the draw, each guest sees who they are buying for and that person's answers

## Q1. [Product owner] Which of the capabilities C1-C7 must be in the first version?

The first version must work within 2 weeks (constraint OC2).

A. All of C1-C7 are must-have
B. All except C2: guests add themselves, and the organizer only fixes mistakes by asking guests to re-enter
C. Some others can wait (please say which)
D. Not yet defined
X. Other (please specify)

[Answer]: B

## Q2. [Product owner] How many events can the app run at the same time?

The intent says any organizer may use the app, but it runs on your computer (constraint TC1).

A. One event at a time: the owner's party
B. Several events at once, each organizer seeing only their own event
C. One event now; several events later, not in the first version
D. Not yet defined
X. Other (please specify)

[Answer]: C

## Q3. [Product owner] Can the organizer also take part in the draw?

The organizer must not see the full list of matches (constraint RC3).

A. Yes: the organizer can join as a guest and sees only their own match, like everyone else
B. No: the organizer only runs the event and never takes part
C. The organizer chooses per event
D. Not yet defined
X. Other (please specify)

[Answer]: C

## Q4. [Product owner] What can change after the draw has started?

A. Nothing: the guest list and the matches are locked
B. The organizer can redo the whole draw (everyone gets a new match), for example after someone drops out
C. The organizer can remove or add one person and only the affected matches change
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q5. [Product owner] Must guests answer the organizer's questions?

The success metric says every opted-in guest's answers are visible to their giver.

A. Every question must be answered before a guest can opt in
B. All questions are optional
C. The organizer marks each question as required or optional
D. Not yet defined
X. Other (please specify)

[Answer]: C

## Q6. [Product owner] Should the first version include rules about who cannot draw whom?

For example couples or housemates. The intent left this neither in nor out.

A. Out of the first version
B. In, as a must-have
C. In, only if time allows within the 2 weeks
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q7. [Product owner] In what order should the work be built?

A. Value first: the guest journey end to end (opt in, draw, see match) on one computer, then outside access
B. Risk first: prove guests can reach your computer from outside, then build the features
C. Dependency first: whatever the design says must come first
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q8. [Product owner] Without C2, how is a wrong or duplicate guest entry fixed before the draw?

Follow-up to Q1: the organizer does not add, edit or remove guests in the first version, and after the draw nothing can change (Q4).

A. Each guest can edit or withdraw their own entry until the draw starts
B. The organizer can remove an entry (removal only, no adding or editing)
C. Both A and B
D. No fixes in the first version
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Must-have (Q1): C1, C3, C4, C5, C6 and C7. C2 (the organizer adding, editing and removing guests) is out of the first version; guests add themselves.
- Events (Q2): one event at a time now; several events later, not in the first version.
- Organizer in the draw (Q3): the organizer chooses per event whether to take part; if so they see only their own match.
- After the draw (Q4): nothing can change; the guest list and matches are locked.
- Answers (Q5): the organizer marks each question as required or optional.
- Who-cannot-draw-whom rules (Q6): out of the first version.
- Order (Q7): value first: the guest journey end to end (opt in, draw, see match) on one computer, then outside access.
- Fixing entries (Q8): each guest can edit or withdraw their own entry until the draw starts.

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
