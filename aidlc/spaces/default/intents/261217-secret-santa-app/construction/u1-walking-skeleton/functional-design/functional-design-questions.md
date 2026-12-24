# Functional Design Questions: U1 Walking skeleton

Inputs: `inception/units-generation/unit-of-work.md` (U1), `unit-of-work-story-map.md` (US1.1, US1.2, US2.2, US2.4, US4.3, US5.1, US6.4), `inception/user-stories/stories.md`, `inception/requirements-analysis/requirements.md`, `inception/domain-design/components.md`, `inception/contract-design/contract-summary.md` and `inception/refined-mockups/mockups.md`.

Settled already and carried forward (no question): the limits in NFR9; plain text everywhere (NFR3); secrets of at least 128 bits (NFR2); one transaction per change (ADR-005); the four error kinds; matches stored and the event locked in one step (ADR-003); "(No answer)" for a blank answer on the match page (FR6.1).

## Q1. [Architect] What identifies the event in the event link?

The event link (`/e/{eventId}`) carries no secret (NFR2): it only shows the event page and the join form. Its identifier still decides whether a stranger could stumble on the page.

A. A random identifier that is hard to guess (for example 22 random characters), made when the event is created (Recommended)
B. A short fixed word, such as `/e/party`
C. No identifier: the event page is simply `/e`, since there is only one event
D. A short random code (for example 6 characters) that is easy to read out
X. Other (please specify)

[Answer]: A

## Q2. [Architect] Where does the start of each full link come from?

The organizer link, event link and personal link are shown as full web addresses to copy (S2, S4). The app runs on your computer, so a request made there sees a local address that guests cannot open. The way guests reach your computer is chosen in Infrastructure Design (contract review R-02).

A. One public base address set when the app starts (for example in a settings file), used for every link and never used by the hosting-computer check (Recommended)
B. Taken from each request's own address (the address the browser used)
C. Show only the part after the address (for example `/p/…`) and let people add the rest
X. Other (please specify)

[Answer]: A

## Q3. [Design] Which wording does S1 use when the event name is empty?

The story (AC1.1.2) says "Give your event a name". The approved refined mockups say "Error: Enter an event name.", in the same style as every other error.

A. The refined mockups' wording: "Error: Enter an event name." (Recommended)
B. The story's wording: "Give your event a name"
X. Other (please specify)

[Answer]: A

## Q4. [Design] What does a personal link show before the draw while only the skeleton is built?

S5 My entry (editing and withdrawing) is built in U3. S4's "Go to my entry" button and a guest's personal link still need somewhere to go in the skeleton.

A. A simple read-only page: "Your entry — <event name>", the guest's name, email and answers, and "The draw hasn't started yet." U3 later turns it into the editable S5 (Recommended)
B. Only "The draw hasn't started yet. Come back after the draw.", with no entry details
C. Leave out "Go to my entry" until U3, and show the S7a not-found page before the draw
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- **Event link (Q1):** the event gets a random, hard-to-guess identifier when it is created; `/e/{eventId}` with any other value shows S7a.
- **Full links (Q2):** every link is built from one public base address set when the app starts; the hosting-computer check never uses it. Until Infrastructure Design picks the guest route, it can be set to the computer's own address for local tests.
- **S1 wording (Q3):** empty name shows "Error: Enter an event name.", as in the refined mockups.
- **Entry page before the draw (Q4):** a read-only page with the guest's name, email and answers and "The draw hasn't started yet."; U3 makes it editable.
- **Draw (carried forward):** every valid set of matches is possible (AC4.3.4), so pairs who buy for each other can happen. The skeleton refuses a draw with fewer than 2 people (it cannot work); U4 raises the minimum to 3.
- **Links by kind (contract review R-04):** an organizer secret opens only `/o/…`, a personal secret only `/p/…`; anything else shows the identical S7a page.
- **Welcome page:** S4 can be reopened with the personal link; it shows nothing the link does not already open.
- **Skeleton limits:** questions are seeded in tests; the organizer, if taking part, joins through the event page like any guest (organizer marking comes in U2).

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
