# Domain Design — Questions

Context: `inception/requirements-analysis/requirements.md` (FR1-FR8, NFR1-NFR13), `inception/user-stories/stories.md` (25 stories), `inception/practices-discovery/team-practices.md` (pure logic apart from page code, randomness passed in) and `inception/refined-mockups/` (screens S1-S8). This stage names the building blocks of code and who owns which data. It does not choose the stack, the deployment shape or the way guests reach the computer.

## Q1. [Architect] How should the app be split into building blocks?

A. Five blocks by job: **Event** (the event, expectations, questions, take-part choice), **Guests** (each guest's entry and answers), **Draw** (pure matching logic plus the stored matches), **Access** (every link secret and what it opens, plus the hosting-computer check), and **Pages** (the screens, which only call the other four)
B. Three blocks: one **Event** block owning everything stored, a pure **Draw** block, and **Pages**
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q2. [Architect] Where do the link secrets live?

The organizer link and every personal link carry a 128-bit secret (NFR2).

A. In one place (Access): it creates every secret, looks up what a secret opens (organizer page, a guest's entry, or nothing), and deletes them all when the event goes; no other block ever sees a raw secret
B. Each owner keeps its own: Event keeps the organizer secret, Guests keeps each personal secret
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q3. [Architect] Who owns the matches?

A. Draw owns them as its own record (giver → recipient), written once in a single step that also locks the event
B. Each guest's entry stores whom they buy for
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q4. [Architect] How should "opened on the hosting computer" (FR2.5, US6.2) be decided?

The requirements review flagged that a guest coming in through a tunnel or port forward must never count as the host.

A. Only a request made on the hosting computer itself, to its own local address, counts; the guest route must reach the app in a way that never looks local, and Infrastructure Design must prove it with a test
B. Drop the shortcut: on start-up the app prints the organizer link in the owner's terminal window instead, so nothing over the network is ever trusted as the host
C. Both: print the link at start-up, and keep the local-only page as well
D. Not yet defined
X. Other (please specify)

[Answer]: C

## Consolidated Summary Confirmation

- Building blocks (Q1): five: Event (the event, expectations, questions, take-part choice), Guests (entries and answers), Draw (pure matching logic with the random source passed in, plus the stored matches), Access (link secrets and the hosting-computer check), Pages (screens only, calling the other four).
- Link secrets (Q2): Access creates every 128-bit secret, looks up what it opens, and deletes them all with the event; no other block sees a raw secret.
- Matches (Q3): Draw owns a giver → recipient record, written once in a single step that also locks the event, so the draw runs only once.
- Hosting computer (Q4): both: the app prints the organizer link in the owner's terminal at start-up, and the organizer page also opens without the link only for requests made on the hosting computer to its own local address; Infrastructure Design must prove the guest route never looks local.
- Not decided here: the stack, the deployment shape and the way guests reach the computer.

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
