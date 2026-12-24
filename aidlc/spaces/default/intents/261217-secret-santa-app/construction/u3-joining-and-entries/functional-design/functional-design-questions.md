# Functional Design Questions: U3 Joining and entries

Inputs: `inception/units-generation/unit-of-work.md` (U3), `unit-of-work-story-map.md` (US2.1, US2.3, US2.5, US2.6, US3.1, US3.2 and U3's share of US4.4), `inception/user-stories/stories.md`, `inception/requirements-analysis/requirements.md` (FR3.1, FR3.3, FR3.5, FR3.6, FR4.1, FR4.2, FR5.5, NFR10), `inception/domain-design/components.md` and `decisions.md` (ADR-005, ADR-006), `inception/contract-design/contract-summary.md` (C1 `/e/`, `/p/` addresses, C2 guests and access functions), `inception/refined-mockups/mockups.md` (S3, S5, S7b, C-04), and the approved code of U1 and U2.

Settled already and carried forward (no question): the exact wording of S3, S5 and S7b from the mockups; field limits and messages as on S3; duplicate email compared without case or surrounding spaces, with the S3 message (already refused at join by U1); at most 20 people, the organizer included when they joined; joining refused after the draw with the U1 closed message; S5 saves each field as it is left, and a value that breaks a rule shows "Not saved: …" and keeps the stored value (mockups Q5); "Needs an answer" on S5 (built by U2); Withdraw confirms in C-04, removes the entry and answers, leaves a "removed" marker so the old link shows S7b, and joining again gives a new link; after the draw S5 becomes S6 and every change is refused; guest pages keep working with scripts turned off (U2 Q4), so a Withdraw without scripts goes through a confirmation page, as deleting the event does on S2.

## Q1. [Withdraw] The organizer can join as a guest. If they press Withdraw on their own entry page, what should happen?

A. They are removed like any guest, and "Are you taking part?" on the organizer page switches to No (Recommended)
B. Refuse: the entry page tells them to use "Are you taking part?" on the organizer page instead
X. Other (please specify)

[Answer]: A

## Q2. [My entry] With scripts turned off, S5 cannot save as each field is left. How should it save?

A. A "Save changes" button under the fields; each field that passes is saved, and each that breaks a rule shows "Not saved: …" and keeps its stored value, the same as autosave (Recommended)
B. A "Save changes" button that saves nothing unless every field passes
X. Other (please specify)

[Answer]: A

## Q3. [Event page] The mockup shows "6 people have joined so far." What should it say when nobody, or one person, has joined?

A. "No one has joined yet." and "1 person has joined so far." (Recommended)
B. "0 people have joined so far." and "1 person has joined so far."
X. Other (please specify)

[Answer]: A
