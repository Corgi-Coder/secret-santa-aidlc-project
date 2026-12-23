# Functional Design Questions: U4 Draw rules

Inputs: `inception/units-generation/unit-of-work.md` (U4), `unit-of-work-story-map.md` (US4.1, US4.2, US4.5 and U4's share of US4.4), `inception/user-stories/stories.md`, `inception/requirements-analysis/requirements.md` (FR5.1, FR5.2, FR5.5, FR5.6, NFR1, NFR4, NFR10), `inception/contract-design/contract-summary.md` (`POST /o/{organizerSecret}/draw`, `draw.runDraw`, the `too-few` and `already-drawn` reasons), `inception/refined-mockups/` (mockups.md S2 bar and "Start the draw?" dialog, interaction-spec.md C-07, accessibility-checklist.md A7 and A11b), and the code U1-U3 built (the draw itself, the lock and the locked organizer view already exist).

Settled already and carried forward (no question): at least 3 people, the organizer included when they joined; the bar's three states and wording from C-07; the "Start the draw?" text from the mockup; Cancel and Escape change nothing and return focus to Start the draw; the draw runs once, inside one transaction that also locks the event; a join at the same moment is either in the draw or refused as closed; the locked organizer view shows no matches; the bar stops being fixed on short windows and at 200% zoom; without scripts, Start the draw opens a confirmation page, as deleting the event does.

## Q1. [Start the draw] A required question added after some guests joined leaves them with "Needs an answer". If the organizer starts the draw while anyone still has one, what should happen?

A. Allow it: the confirmation also says how many people haven't answered every required question, and their givers see "(No answer)" (Recommended)
B. Refuse the draw until everyone has answered every required question, naming how many still need to
C. Allow it with no extra warning
X. Other (please specify)

[Answer]: A
