# Performance Requirements: U5 Links and recovery

Inputs: `inception/requirements-analysis/requirements.md` (NFR4, NFR5, NFR6), `inception/refined-mockups/` (C-06, the personal-link dialog), `construction/u5-links-and-recovery/functional-design/` (functional-spec.md W1-W4, rules.md BR1.1-BR3.1).

## Targets

| ID | Target | How it is checked |
|----|--------|-------------------|
| NFR6.1 | With 20 guests, 95% of S2 loads (including the picker), link lookups, no-script link pages and `/organizer` loads answer within 1 second, measured at the host | Test: 20 runs of each with 20 guests and 20 questions; each under 1 s |
| NFR6.2 | The picker comes from one query over the guests (id, name, email). A lookup is one query for the guest and one for their live secret; nothing runs per guest on lookup | Code review |
| NFR4.1 | The picker, the dialog, the no-script page and the host page meet WCAG 2.1 AA (BR1.3, R-05):<br>• the select has a visible label "Guest";<br>• Show their link is a real button;<br>• the dialog is a native modal `<dialog>` labelled by its heading, with focus on the link field when it opens, Escape and Close closing it, and focus returning to Show their link;<br>• "Copied ✓" is announced in a polite live region;<br>• the failure texts are in a `role="alert"` region;<br>• the host page's Show organizer link is a native disclosure that works by keyboard without scripts | Script tests (focus and Escape); request tests (labels, roles); by-hand keyboard pass |
| NFR5.1 | Below 768 px wide, the picker's select and button stack full width (C-06). At 320 px and 200% zoom, the dialog, the link field and the host page fit without sideways scrolling, and long links wrap or scroll inside their field | By-hand check at 320 px and 200% |
