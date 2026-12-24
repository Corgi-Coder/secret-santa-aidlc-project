# Interaction Specification

Inputs: `mockups.md` (screens S1-S8), `inception/user-stories/stories.md`, `inception/requirements-analysis/requirements.md`, `ideation/rough-mockups/user-flow.md`, and the answers in `refined-mockups-questions.md`. Components use the template in `.claude/knowledge/aidlc-design-agent/component-spec-template.md`. Breakpoints: mobile 320-767 px, tablet 768-1023 px, desktop ≥ 1024 px.

## Interaction Rules (all screens)

- **Plain text**: every value a person typed is inserted as text, never as markup (NFR3).
- **Autosave** (Q4, Q5): on S2 and S5, a field saves when focus leaves it and its value changed. Joining (S3) and creating the event (S1) use a button.
- **Destructive actions** (Q4): Withdraw, Start the draw, Delete event, Delete question (it also removes guests' answers, AC1.5.3) and switching take-part from Yes to No after joining open C-04 Confirm dialog naming what will happen.
- **One request at a time**: a button that sends something is disabled and labelled with "…ing" until the answer arrives; a second press does nothing (AC2.2.5, AC4.5.1).
- **Lock after the draw**: if a save, join or withdraw reaches the app after the draw started, the screen shows "The draw has started, so this can't be changed" and reloads into its locked state (AC4.4.1, AC4.5.2).
- **Lost connection**: if a save cannot reach the app, the field shows "Not saved: can't reach the app. Try again." and keeps what was typed. If Join, Create event or a dialog's confirm cannot reach the app, the error summary (or the dialog) reads "Error: Couldn't reach the app. Check your connection and try again.", the button is enabled again and everything typed is kept.
- **Loading**: pages arrive ready, with no separate loading screen; actions in progress show their "…ing" label.
- **Stale page**: when what the page showed has changed (the event filled up, the draw started, the joined count moved), the app's answer wins: the screen shows the current message and state instead of acting on the old one (NFR10).
- **Reduced motion**: no animation longer than 200 ms; none at all when the system asks for reduced motion.

## C-01 Autosave field

| Field | Value |
|---|---|
| Component | Autosave field |
| Description | A labelled text input or text area that saves itself when left |
| Category | input |

### States

| State | Description | Trigger |
|---|---|---|
| default | Shows the stored value | page load |
| focus | 3 px green focus outline | Tab key / click |
| saving | "Saving…" beside the field | focus leaves a changed field |
| saved | "Saved ✓" for 3 s, then nothing | save accepted |
| error | "Not saved: <reason>" under the field; stored value kept; typed text stays in the box | rule broken or app unreachable |
| needs-answer | "Needs an answer" beside a required, empty answer | required question added after joining |
| locked | Read-only text, no input | draw has started |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| label | string | yes | — | Visible label above or beside the field |
| value | string | yes | "" | Stored value |
| maxLength | number | yes | — | Limit from NFR9 |
| required | boolean | no | false | Empty value is an error |
| kind | text \| email \| multiline | no | text | Input type |
| locked | boolean | no | false | Shows read-only text |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| mobile (<768px) | Label above, full-width field, status below the field |
| tablet (768–1024px) | Label above, status beside |
| desktop (>1024px) | Label beside on S3/S5, above on S2 |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | Native input / textarea |
| Keyboard interaction | Tab to focus; leaving the field saves |
| Label / aria-label | Visible `<label>`; "(optional)" in the label text |
| Contrast ratio | WCAG AA (4.5:1 text, 3:1 UI components) |
| Screen reader | Status announced through a polite live region; error tied with `aria-describedby` and `aria-invalid` |
| Focus management | Focus stays where the person moved it; never pulled back on error |

## C-02 Copy link field

| Field | Value |
|---|---|
| Component | Copy link field |
| Description | Read-only link with a Copy button |
| Category | display |

### States

| State | Description | Trigger |
|---|---|---|
| default | Link shown in a read-only field | page load |
| copied | "Copied ✓" beside the button for 3 s | copy succeeded |
| error | "Couldn't copy — select the link and copy it yourself" | copy refused by the browser |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| label | string | yes | — | e.g. "Organizer link — keep this private" |
| url | string | yes | — | The link |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| mobile (<768px) | Link wraps; Copy button full width below |
| tablet (768–1024px) | Button beside the field |
| desktop (>1024px) | Button beside the field |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | Read-only input + native button |
| Keyboard interaction | Tab to the button, Enter or Space copies |
| Label / aria-label | Button name "Copy <label>" |
| Contrast ratio | WCAG AA |
| Screen reader | "Copied" announced politely |
| Focus management | Focus stays on the button |

## C-03 Question editor (S2)

| Field | Value |
|---|---|
| Component | Question editor |
| Description | List of questions, each with wording, Required/Optional choice and Delete |
| Category | input |

### States

| State | Description | Trigger |
|---|---|---|
| empty | "No questions yet. Guests will only give their name and email." | no questions |
| default | Numbered rows | questions exist |
| new-row | Empty wording field with focus; not stored yet | "+ Add a question" pressed |
| row-saved | Wording stored when the field is left with text in it; a row left empty is removed silently | focus leaves a new or changed row |
| choice-saved | Required/Optional stored as soon as the select changes; "Saved ✓" beside it | select changed |
| confirm-delete | C-04: "Delete this question? '<wording>' and every guest's answer to it will be removed. This can't be undone." (without the answers clause when no one answered it) | Delete pressed |
| at-limit | Add replaced by "You've reached the limit of 20 questions." | 20 questions |
| locked | Plain numbered list with "(Required)/(Optional)" in words | draw started |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| questions | list of {text, required} | yes | [] | Current questions |
| locked | boolean | no | false | After the draw |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| mobile (<768px) | Wording field full width; choice and Delete on the next line |
| tablet (768–1024px) | One row per question |
| desktop (>1024px) | One row per question |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | Ordered list; each row a group labelled "Question <n>" |
| Keyboard interaction | Tab through wording, choice (native select), Delete |
| Label / aria-label | Delete button named "Delete question <n>" |
| Contrast ratio | WCAG AA |
| Screen reader | Adding or deleting announces "Question added" / "Question deleted" |
| Focus management | After Add, focus moves to the new wording field; after a confirmed Delete, to the next row or the Add button; after Cancel, back to that row's Delete button |

## C-04 Confirm dialog

| Field | Value |
|---|---|
| Component | Confirm dialog |
| Description | Modal that names the consequence and asks to confirm |
| Category | feedback |

### States

| State | Description | Trigger |
|---|---|---|
| open | Dialog over a dimmed page | destructive button pressed |
| working | Confirm button disabled, "…ing" label | confirm pressed |
| error | Message inside the dialog, e.g. "The draw has already started" | request refused |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| title | string | yes | — | e.g. "Start the draw?" |
| body | string | yes | — | What will happen |
| confirmLabel | string | yes | — | Repeats the action |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| mobile (<768px) | Full width with 16 px margin; buttons stacked, Cancel last |
| tablet (768–1024px) | 480 px wide |
| desktop (>1024px) | 480 px wide |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | `dialog` with `aria-modal="true"`, labelled by its title |
| Keyboard interaction | Focus kept inside; Escape cancels (AC4.2.3) |
| Label / aria-label | Title as `aria-labelledby`, body as `aria-describedby` |
| Contrast ratio | WCAG AA |
| Screen reader | Title and body read on open |
| Focus management | Opens on Cancel (the safe choice); on close returns to the button that opened it |

## C-05 Status message

| Field | Value |
|---|---|
| Component | Status message |
| Description | Page-level message for empty, success, error and locked states |
| Category | feedback |

### States

| State | Description | Trigger |
|---|---|---|
| info | Green border, ⓘ icon | empty or locked states |
| success | Green, ✓ icon | e.g. after withdraw |
| error | Red, ⚠ icon, "Error:" prefix; summary links to each field | failed submit |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| kind | info \| success \| error | yes | — | Look and announcement |
| text | string | yes | — | Message |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| mobile (<768px) | Full width |
| tablet (768–1024px) | Column width |
| desktop (>1024px) | Column width |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | `status` for info/success; `alert` for error |
| Keyboard interaction | Error summary links move focus to their field |
| Label / aria-label | Icon is decorative; meaning is in the text |
| Contrast ratio | WCAG AA |
| Screen reader | Announced when it appears |
| Focus management | Error summary receives focus after a failed submit |

## C-06 Guest picker (S2 "Lost a link?")

| Field | Value |
|---|---|
| Component | Guest picker |
| Description | Native select of guests by "name (email)" with Show their link |
| Category | input |

### States

| State | Description | Trigger |
|---|---|---|
| empty | "No one has joined yet." | no guests |
| default | Guests sorted by name, then email | guests exist |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| guests | list of {name, email} | yes | [] | Joined guests |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| mobile (<768px) | Select and button stacked, full width |
| tablet (768–1024px) | Side by side |
| desktop (>1024px) | Side by side |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | Native select + button |
| Keyboard interaction | Arrow keys choose, Enter on the button opens the link dialog |
| Label / aria-label | Visible label "Guest" |
| Contrast ratio | WCAG AA |
| Screen reader | Option text includes the email so same names differ (AC6.1.2) |
| Focus management | The link dialog (C-04 layout, Close only) returns focus to the button |

## C-07 Draw bar (S2)

| Field | Value |
|---|---|
| Component | Draw bar |
| Description | Bar fixed to the bottom of the window with the count and Start the draw |
| Category | navigation |

### States

| State | Description | Trigger |
|---|---|---|
| too-few | Button disabled; "At least 3 people must join first" | fewer than 3 joined |
| ready | "<n> people are in." + enabled button | 3 or more joined |
| locked | "The draw has started. Everything is locked." no button | draw started |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| count | number | yes | 0 | Joined guests |
| drawn | boolean | yes | false | Draw started |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| mobile (<768px) | Text above a full-width button |
| tablet (768–1024px) | Text left, button right |
| desktop (>1024px) | Text left, button right |
| short window (<480px tall) or 200% zoom | Not fixed: sits at the end of the page so it never covers content or the focused item |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | `region` labelled "Draw" placed last in reading order |
| Keyboard interaction | Reached last by Tab; page content has bottom padding so the bar never hides it |
| Label / aria-label | Disabled reason is visible text tied to the button |
| Contrast ratio | WCAG AA |
| Screen reader | Count changes announced politely |
| Focus management | After the draw, focus moves to the bar's locked message |

## C-08 Take-part choice (S2, US1.7)

| Field | Value |
|---|---|
| Component | Take-part choice |
| Description | Two radio buttons, "Yes, I'll join like a guest" and "No, I'm only organizing", with a status line under them |
| Category | input |

### States

| State | Description | Trigger |
|---|---|---|
| yes-not-joined | "You haven't joined yet. [Join from the event page]" | Yes chosen, organizer not in the guest list (AC1.7.1) |
| yes-joined | "You have joined." | organizer joined through the event page (AC1.7.2) |
| no | No status line | No chosen and not joined |
| confirm-leave | C-04: "Stop taking part? Your entry and answers will be removed, as if you withdrew." Cancel restores Yes | No chosen after joining |
| saved | "Saved ✓" for 3 s | choice stored |
| error | "Not saved: <reason>"; the choice returns to the stored value | save refused or app unreachable |
| locked | Plain text "You're taking part: Yes" or "No" | draw started (AC1.7.3) |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| takingPart | boolean | yes | — | Stored choice |
| joined | boolean | yes | false | Organizer is in the guest list |
| locked | boolean | no | false | After the draw |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| mobile (<768px) | Radio buttons stacked |
| tablet (768–1024px) | Side by side |
| desktop (>1024px) | Side by side |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | `fieldset` with `legend` "Will you take part in the draw yourself?" and native radio buttons |
| Keyboard interaction | Arrow keys change the choice; the change saves at once (the status says so, so it is not a surprise change under 3.2.2) |
| Label / aria-label | Each radio has a visible label |
| Contrast ratio | WCAG AA |
| Screen reader | Status line and "Saved" announced politely |
| Focus management | After the dialog closes, focus returns to the radio buttons |

## Flow Changes from the Rough Mockups

- Organizer sections and a fixed draw bar replace the rough single column (Q3).
- Save buttons are replaced by autosave (Q4, Q5); the rough Flow 3 "Save changes" step becomes "leave the field".
- S7 gains a "removed" variant and S8 is new (US1.3, AC3.2.3).

## Assumptions & Open Questions

- The 3-second display of "Saved ✓" and "Copied ✓" is a design default.
