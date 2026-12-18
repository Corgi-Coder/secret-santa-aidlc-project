# Refined Mockups — Questions

Context: the rough wireframes and flows (`ideation/rough-mockups/wireframes.md`, `user-flow.md`), the stories (`inception/user-stories/stories.md`), the requirements (`inception/requirements-analysis/requirements.md`) and team practices. Already settled: computers first and works on phones from 320 pixels wide, simple and festive look, WCAG 2.1 AA, no existing design system. Screen states (empty, error, success, partial) follow the stories' acceptance criteria and need no question.

## Q1. [Designer] Which festive colours?

All colour pairs will meet WCAG AA contrast.

A. Classic: deep red and pine green on a warm white
B. Winter: night blue and silver on a pale white
C. Warm: gold and cranberry on cream
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q2. [Designer] How much decoration?

A. Light: a small festive icon in the header and a coloured band; nothing else
B. Colours only, no icons
C. More: small illustrations on the empty and success screens
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q3. [Designer] How should the organizer page be laid out?

It holds the links, expectations, questions, joined guests, lost-link lookup, Start the draw and Delete event.

A. One page with clearly headed sections, the most-used first, and Start the draw always visible at the end
B. Tabs: Setup, Guests, Draw
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q4. [Designer] How are changes saved and destructive actions confirmed?

A. An explicit Save button per section with a "Saved" message; Withdraw, Start the draw and Delete event ask in a dialog that names what will happen
B. Changes save automatically as you type; confirmations in a dialog
C. Explicit Save buttons; confirmations on a separate page instead of a dialog
D. Not yet defined
X. Other (please specify)

[Answer]: B

## Q5. [Designer] Follow-up to Q4: where does automatic saving apply?

The approved stories expect a "Saved" message after a change (AC1.4.1, AC3.1.1), and a guest's entry has rules (name, valid email, required answers) that a half-typed value can break.

A. Everywhere a change is edited (organizer page and a guest's own entry): each field saves when you leave it, "Saved" appears beside it, and a value that breaks a rule is not saved and shows its message instead. Joining still uses a Join button
B. Only on the organizer page; a guest's own entry keeps a Save changes button so all the rules are checked together
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Colours (Q1): classic deep red and pine green on a warm white, every pair meeting WCAG AA contrast.
- Decoration (Q2): light: a small festive icon in the header and a coloured band, nothing else.
- Organizer page (Q3): one page with clearly headed sections, most-used first, Start the draw always visible at the end.
- Saving (Q4, Q5): changes save automatically when you leave a field, on the organizer page and on a guest's own entry; "Saved" appears beside the field; a value that breaks a rule is not saved and shows its message. Joining and creating the event still use a button. Withdraw, Start the draw and Delete event confirm in a dialog that names what will happen.
- Carried in: computers first and phones from 320 pixels wide; WCAG 2.1 AA; screen states follow the stories' acceptance criteria; no existing design system, so a small set of components is defined here.

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
