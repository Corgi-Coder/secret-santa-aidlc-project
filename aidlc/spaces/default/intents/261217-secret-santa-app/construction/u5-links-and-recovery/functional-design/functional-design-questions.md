# Functional Design Questions: U5 Links and recovery

Inputs: `inception/units-generation/unit-of-work.md` (U5), `unit-of-work-story-map.md` (US6.1, US6.2), `inception/user-stories/stories.md` (AC6.1.1-AC6.1.3, AC6.2.1, AC6.2.2), `inception/requirements-analysis/requirements.md` (FR2.5, FR7.1, NFR1, NFR2, NFR4), `inception/domain-design/decisions.md` (ADR-004), `inception/contract-design/contract-summary.md` (`GET /organizer`, `GET /o/{organizerSecret}/guests/{guestId}/link`, `isHostRequest`, `personalSecretFor`, `organizerSecret`), `inception/refined-mockups/` (mockups.md S2 "Lost a link?", the personal-link dialog and the hosting-computer notice; interaction-spec.md C-06), U1's `infrastructure-design/infrastructure-specification.md` (the host-only listener on `127.0.0.1:<SANTA_HOST_PORT>` and the `isHostRequest` rule), and the code U1-U4 built.

Settled already and carried forward (no question): the picker lists every joined guest, the organizer's own entry included, as "name (email)" sorted by name then email, and says "No one has joined yet." when empty; "Show their link" opens the "<name>'s personal link" dialog with Copy, the warning from the mockup and Close; it works before and after the draw and never lists matches; without scripts, "Show their link" opens a plain page with the same text, as deleting the event and starting the draw do; the no-link page answers only on the host-only listener, from the computer's own address, with a `Host` of `127.0.0.1` or `localhost` on that port, and every other request gets the identical not-found page; a test proves the guest route never reaches it.

## Q1. [Hosting computer] When you open the app on your own computer without the organizer link, what should that page show?

A. A short page: "Opened on the hosting computer." and Show organizer link; you then open the full organizer page from that link (Recommended)
B. The full organizer page with all its controls, plus the notice at the top
X. Other (please specify)

[Answer]: A

## Q2. [Hosting computer] If no event has been set up yet when you open that page, what should it say?

A. "No event has been set up yet." with a link to the start page to create one (Recommended)
B. The not-found page, as for any other unknown address
X. Other (please specify)

[Answer]: A

## Q3. [Start-up message] When should the app print the organizer link in your terminal window?

A. At every start, when an event exists; with no event, it prints that none is set up yet and the address to create one (Recommended)
B. At every start, and also as soon as a new event is created
X. Other (please specify)

[Answer]: A

## Change after the owner's by-hand check (2026-12-23)

The owner's feedback from the round 1-2 browser and phone checks (message 44312385): new guests appeared on the organizer page only after a refresh; the "Lost a link?" drop-down breaks the look of "Questions for guests" above it, so it should be a numbered list of the guests, like the questions, with each link already shown and nothing generated on a click; and the forms should have more holiday theming. Q4-Q7 settle the details (message 51a23cbc).

## Q4. [Live list] How should the organizer page keep its guest list current without a refresh?

A. While the page is open, check every 10 seconds and update the list; pause while the tab is hidden (Recommended)
B. The same, every 30 seconds
C. A Refresh list button, nothing automatic
X. Other (please specify)

[Answer]: A

## Q5. [Link rows] Each numbered row shows the guest's name, email, personal link and a Copy button. How should the warning appear?

A. One warning above the list: "Send each link only to that guest. If you open one yourself, you'll see who they're buying for." (Recommended)
B. Links hidden until a Show link button beside each row reveals that row's link and Copy
X. Other (please specify)

[Answer]: A

## Q6. [Theme] What kind of holiday theme around the forms?

A. Festive colors and trim: deep red and pine green, a candy-stripe border on cards and the page header, a small gift or snowflake mark beside headings; CSS only, readable contrast (Recommended)
B. Subtle accents only: red and green on headings, buttons and borders
C. Full seasonal look: A plus a soft snowfall background pattern and a decorated header banner
X. Other (please specify)

[Answer]: A

## Q7. [Process] Units 2, 4 and 5 are signed off. How should these changes go through the workflow?

A. Reopen design and code for the affected unit in this piece of work, with design notes, tests first, review, and Build and Test again (Recommended)
B. A separate follow-up piece of work after this one is merged
C. Fix directly on the branch, skipping design and review
X. Other (please specify)

[Answer]: A
