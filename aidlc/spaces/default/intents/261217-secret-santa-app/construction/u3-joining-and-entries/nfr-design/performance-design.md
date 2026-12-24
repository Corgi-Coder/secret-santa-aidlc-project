# Performance Design: U3 Joining and entries

Inputs: `construction/u3-joining-and-entries/nfr-requirements/performance-requirements.md` (NFR6.1, NFR6.2, NFR4.1, NFR5.1) and the existing stack (synchronous `node:sqlite`, server-rendered pages, the one page script).

## Queries

| Page or action | Queries |
|----------------|---------|
| S3 | event (1), questions (1), `COUNT(*)` of guests (1) (NFR6.2) |
| S5 | resolve secret (1), event (1), guest (1), answers (1), questions (1), unanswered-required (1 + the questions already read) |
| Field save | resolve (1), event (1), one check query, one write |
| Join | as built, plus one `COUNT(*)` |

No query runs per question or per guest. With at most 20 guests and 20 questions each answer is a few milliseconds on the owner's computer, far inside NFR6.1's 1 second.

## Browser side

Autosave sends one request when a changed field is left (`change` event), never per keystroke, through `serialSaver`, so one field never has two saves in flight. Pages carry no extra files: S5 reuses `site.css` and `site.js`, cached for 5 minutes (as built).

## Accessibility and small screens (NFR4.1, NFR5.1)

- Each S5 field has its own status element with `role="status"` and `aria-live="polite"`, holding "Saving…", "Saved ✓", "Not saved: …" or "Needs an answer" as text; colour only adds to the text.
- The C-04 withdraw dialog uses the existing `wireDialog`: focus moves to Cancel on open, stays inside, and returns to the Withdraw button on Cancel or Escape.
- The no-script error summary reuses U1's `errorSummary`, which is focused on load and links to each refused field.
- Layout reuses the existing single-column rules in `site.css`; long values wrap with `overflow-wrap: anywhere`, so nothing scrolls sideways at 320 px.
