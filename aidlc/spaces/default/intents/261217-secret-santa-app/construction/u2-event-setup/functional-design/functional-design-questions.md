# Functional Design Questions: U2 Event setup

Inputs: `inception/units-generation/unit-of-work.md` (U2), `unit-of-work-story-map.md` (US1.3-US1.7, US6.3, U2's share of US4.4), `inception/user-stories/stories.md`, `inception/requirements-analysis/requirements.md` (FR1.3, FR2.1-FR2.4, FR2.6, FR5.5, NFR1, NFR8, NFR9), `inception/domain-design/components.md` and `decisions.md` (ADR-006), `inception/contract-design/contract-summary.md` (C1 paths for expectations, questions, take-part, organizer join), `inception/refined-mockups/mockups.md` (S2, S8, C-01, C-03, C-04, C-08) and U1's approved design and code.

Settled already and carried forward (no question): the exact wording and states from the S2/S8 mockups; autosave on leaving a field through background requests (contract C1); questions 1-200 characters, at most 20, kept in the order added; editing a question's wording keeps answers, deleting it removes its answers (AC1.5.2, AC1.5.3); a new required question shows as unanswered to earlier guests (AC1.5.4); the organizer joins through the organizer-mode join form and is marked as the organizer (ADR-006); choosing "No" after joining removes the organizer's entry after the C-04 confirmation; deleting the event removes every record in one transaction and then the backups (NFR Design Q2); after the draw these sections are read-only and every change is refused.

## Q1. [Who has joined] In what order should the organizer see the names?

A. Alphabetical, ignoring upper/lower case, with join order breaking ties (as in the mockup's sample) (Recommended)
B. In the order people joined
X. Other (please specify)

[Answer]: A

## Q2. [Questions] If the organizer switches a question from Optional to Required after some guests left it blank, what should happen?

A. Treat it like a new required question: those guests see it as "Needs an answer" in their entry and must answer it before saving other changes; nothing is refused (Recommended)
B. Refuse the switch once anyone has left it blank
X. Other (please specify)

[Answer]: A

## Q3. [Delete event] The data is removed in one step, then the backup files. If a backup file cannot be removed (for example it is open in another program), what should happen?

A. The event is still deleted; the confirmation page names the backup files that could not be removed so the owner can delete them by hand (Recommended)
B. Stop before deleting anything and say which file is in the way
X. Other (please specify)

[Answer]: A

## Q4. [Autosave] The organizer page saves as each field is left, using the page's own script. Should it also work in a browser with scripts turned off?

A. No: the organizer page needs scripts on and says so in a notice if they are off; guest pages keep working without scripts (Recommended)
B. Yes: add a Save button to each section that works without scripts, with autosave on top
X. Other (please specify)

[Answer]: A
