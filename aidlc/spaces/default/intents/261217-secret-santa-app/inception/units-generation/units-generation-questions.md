# Units Generation — Questions

Context: the five building blocks in `inception/domain-design/components.md` (Event, Guests, Draw, Access, Pages) and ADR-001 to ADR-006, the 25 stories, the refined mockups (S1-S8, C-01 to C-08) and the team practices. The team always builds a thin end-to-end slice first (walking skeleton): the organizer sets up the event, a guest joins from their own device, the draw runs and the guest sees their match. This stage cuts the work into Units and says which Unit needs which; which Unit is built when, after the first, is decided in Delivery Planning.

## Q1. [Architect] How should the work be cut into Units?

A. By feature slice: Unit 1 is the end-to-end skeleton through all five blocks; each later Unit completes one area of the app (setup, joining and entries, the draw rules, links and recovery) through every block it touches
B. By building block: Unit 1 is the skeleton, then one Unit per block (Event, Guests, Draw, Access, Pages)
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q2. [Architect] How big should the Units be?

A. About five: the skeleton plus four feature Units, each a few days' work
B. About three: the skeleton plus two larger Units
C. About eight: the skeleton plus seven small Units
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q3. [Architect] How is the app deployed?

A. One app, started as one program on your computer, with one data store; every Unit adds to it
B. Separate programs per Unit, talking to each other over the network
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q4. [Architect] How should later Units depend on each other?

A. Every later Unit needs only the skeleton, so any of them could be built next (Delivery Planning picks the order)
B. A strict chain: each Unit needs the one before it
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q5. [Architect] Follow-up to Q4: the "everything locks after the draw" story

US4.4 says that after the draw nobody can change expectations or questions, edit or withdraw an entry, or change the take-part choice. Its tests need those actions to exist, and they are built in the setup Unit and the joining-and-entries Unit, so the draw-rules Unit cannot pass its tests with only the skeleton.

A. The draw-rules Unit also needs the setup Unit and the joining-and-entries Unit; every other later Unit needs only the skeleton
B. Each Unit locks the actions it builds and tests that lock itself; the draw-rules Unit keeps only the draw's own rules (at least 3 people, confirm, run once, the locked organizer view), so it still needs only the skeleton
C. Not yet defined
X. Other (please specify)

[Answer]: B

## Consolidated Summary Confirmation

- Cut (Q1): by feature slice. Unit 1 is the walking skeleton through all five blocks; each later Unit completes one area of the app through every block it touches.
- Size (Q2): five Units:
  - U1 walking skeleton: create the event, the organizer and event links, join with details and answers, the personal link, a fair draw, the match page, the not-found page, the data store, and reaching the app from another device.
  - U2 event setup: one event at a time, expectations, the question editor, who has joined, the take-part choice, delete event.
  - U3 joining and entries: the event page count, duplicate email, full event, closed after the draw, editing and withdrawing an entry.
  - U4 draw rules: at least 3 people, the confirmation, run once, the locked organizer view.
  - U5 links and recovery: re-sharing a lost link, the hosting-computer page and the start-up message.
- Deployment (Q3): one app, one program on your computer with one data store; every Unit adds to it.
- Dependencies (Q4, Q5): U2-U5 each need only U1. Each Unit locks and tests the actions it builds after the draw, so "everything locks after the draw" (US4.4) is shared by U2, U3 and U4.
- Kinds: U1-U5 are each `service` (they add to the one running app).
- Not decided here: which Unit after U1 is built first (Delivery Planning).

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
