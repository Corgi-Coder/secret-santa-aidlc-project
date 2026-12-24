# Accessibility Checklist (WCAG 2.1 AA)

Inputs: `mockups.md`, `interaction-spec.md`, `design-system-mapping.md`, `inception/requirements-analysis/requirements.md` (NFR3, NFR4, NFR5) and `inception/user-stories/stories.md`. Each item is a pass/fail check for Build and Test. Owner rule: any visible UI issue found is raised with the owner before an approval point.

## Every Screen

| # | Check | WCAG | Pass when |
|---|-------|------|-----------|
| A1 | Page language set | 3.1.1 | The page declares English |
| A2 | Skip link | 2.4.1 | First Tab stop is "Skip to main content" and it moves focus to `main` |
| A3 | Landmarks | 1.3.1 | One `header` and one `main` per page |
| A4 | Headings | 1.3.1, 2.4.6 | Exactly one h1; h2s for sections; no skipped levels |
| A5 | Keyboard | 2.1.1, 2.1.2 | Every action works with Tab, Shift+Tab, Enter, Space, arrows and Escape; no trap except inside an open dialog |
| A6 | Visible focus | 2.4.7 | Every focusable item shows the 3 px green outline |
| A7 | Focus order | 2.4.3 | Tab order matches the visual order top to bottom; the draw bar comes last |
| A8 | Text contrast | 1.4.3 | Every text pair measures at least 4.5:1 (3:1 for 18.66 px bold or 24 px and up) |
| A9 | Non-text contrast | 1.4.11 | Field borders, focus outline and icons measure at least 3:1 |
| A10 | Not colour alone | 1.4.1 | Errors say "Error:" and successes say "Saved"/"Copied" with an icon |
| A11 | Zoom and reflow | 1.4.4, 1.4.10 | At 200% zoom and at 320 px width, nothing is cut off and no sideways scrolling is needed |
| A11b | Draw bar never hides content | 1.4.10, 2.4.7 | On S2 at 200% zoom, at 320 px width and in a window under 480 px tall, the draw bar covers no content and no focused item (it stops being fixed there) |
| A12 | Text spacing | 1.4.12 | Increasing line, letter and word spacing loses no content |
| A13 | Touch targets | (2.5.5 AAA, adopted) | Buttons and links at least 44 × 44 px |
| A14 | Reduced motion | 2.3.3 (adopted) | No animation when the system asks for reduced motion |
| A15 | Plain text | NFR3 | Typing `<b>x</b><script>alert(1)</script>` in any field shows exactly those characters and runs nothing |
| A16 | No time limit | 2.2.1 | No screen times out or logs anyone out |

## Forms (S1, S2, S3, S5)

| # | Check | WCAG | Pass when |
|---|-------|------|-----------|
| F1 | Labels | 1.3.1, 3.3.2 | Every field has a visible label; optional fields say "(optional)" |
| F2 | Limits shown | 3.3.2 | Fields with limits show them as hint text tied with `aria-describedby` (S1, S2, S3 and S5 all show them) |
| F3 | Errors identified | 3.3.1 | A broken rule shows a text message under the field and sets `aria-invalid` |
| F4 | Error suggestion | 3.3.3 | Messages say how to fix it, e.g. "Enter an email like name@example.com" |
| F5 | Error summary | 3.3.1 | After a failed Join or Create, focus moves to a summary that links to each field |
| F6 | Autosave status | 4.1.3 | "Saving…", "Saved" and "Not saved" are announced without moving focus |
| F7 | No surprise changes | 3.2.2 | Leaving a field saves it but never moves focus or changes the page |
| F8 | Input purpose | 1.3.5 | Name and email fields declare their purpose so browsers can fill them |

## Dialogs (C-04)

| # | Check | WCAG | Pass when |
|---|-------|------|-----------|
| D1 | Role and name | 4.1.2 | Dialog is announced with its title and body |
| D2 | Focus | 2.4.3 | Opens on Cancel; Tab stays inside; Escape cancels; focus returns to the opener |
| D3 | Consequence | 3.3.4 | Withdraw, Start the draw, Delete event, Delete question and stopping taking part after joining state what will happen before confirming |

## Screen by Screen

| Screen | h1 | Keyboard entry point | Extra checks |
|--------|----|----------------------|--------------|
| S1 Create event | "Create your Secret Santa event" | Event name field | F1-F5, F8 |
| S2 Organizer page | "<event> — Organizer" | Skip link, then "Your links" heading after creation | F6-F7, D1-D3, draw bar disabled reason read with the button |
| S3 Event page | "<event>" | Your name field | F1-F5, F8; count announced as text |
| S4 You're in | "You're in, <name>!" | Copy link button | "Copied" announced |
| S5 My entry | "Your entry — <event>" | Your name field | F6-F7; "Needs an answer" in text |
| S6 My match | "You are buying for: <name>" | h1 receives focus on load (tabindex -1) | Answers as a description list |
| S7 Not found / removed | as shown | h1 receives focus on load | — |
| S8 Event already set up | "An event is already set up" | h1 receives focus on load | — |

## How It Is Tested

- Automated scan of every screen in each state.
- Keyboard-only pass of Flows 1-6 (`ideation/rough-mockups/user-flow.md`).
- Screen reader pass (NVDA on Windows) of S3, S5, S6 and the dialogs.
- Contrast measured for every token pair in `design-system-mapping.md`.
- 200% zoom and 320 px width check of every screen.
