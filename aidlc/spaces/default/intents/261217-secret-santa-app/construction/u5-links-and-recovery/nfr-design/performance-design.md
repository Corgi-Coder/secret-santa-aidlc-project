# Performance Design: U5 Links and recovery

Inputs: `construction/u5-links-and-recovery/nfr-requirements/performance-requirements.md` (NFR6.1, NFR6.2, NFR4.1, NFR5.1), `construction/u5-links-and-recovery/functional-design/rules.md` (BR1.1, BR1.3, BR2.2), `inception/refined-mockups/interaction-spec.md` (C-06), and the code as built (`public/site.js` `wireDialog`, `copyLink`; `src/pages/render.js` `copyLink`; `src/logic/names.js`).

## Speed (NFR6.1, NFR6.2)

| Request | Work | Expected |
|---------|------|----------|
| S2 picker | `guests.listGuests()` (as built, one query over the guests), then pure `orderForPicker(rows, collator)` (name with the existing collator, then email with the same collator, then join time) | 20 rows, well under 1 ms |
| Lookup (JSON or page) | One `SELECT` of the guest by primary key, one `SELECT` of the secret by `(kind, subject_id)` | Two indexed reads |
| Host page | One `SELECT` for the event, one for the organizer secret | Two reads |

- **One extra query on S2.** Who has joined uses `guests.listNames()` (name and join time only), so the picker adds one `listGuests()` query over at most 20 guests (R-01).
- **No new index.** `link_secret` holds at most 20 live guest secrets and 1 organizer secret; removed markers grow with each withdraw-and-rejoin, but stay in the tens or hundreds for one party, so a scan is fine and `secret` is already the primary key (R-02).
- **Timing check.** The NFR6.1 test times 20 calls of each request with 20 guests and 20 questions.

## Accessibility (NFR4.1)

**Picker (S2 "Lost a link?"):**
- It is a `<form method="get" action="/o/{s}/link">` containing a `<label for="lost-link-guest">Guest</label>`, a `<select id="lost-link-guest" name="guest">` and a `<button type="submit">Show their link</button>`.
- With no guests, it shows "No one has joined yet." and no form.

**Dialog:** one `<dialog aria-labelledby="guest-link-title" data-testid="guest-link-dialog">` sits in S2. Inside it:
- an `<h2 id="guest-link-title">`;
- the `copyLink` block (label "Personal link", read-only input, Copy, and the existing polite `.copy-status` live region, which says "Copied");
- the warning `<p>`;
- a Close button.

**Page script, `wireGuestLink(doc, net)`:**
1. It catches the form's submit, prevents it and fetches `/o/{s}/guests/{id}/link` with `Accept: application/json`.
2. On 200 it fills the dialog with `textContent` and `.value`, calls `wireDialog(...).show()`, and moves focus to the link input.
3. Close, or Escape (the dialog's `close` event), empties the link field, the heading and the warning, and returns focus to Show their link, through `wireDialog`'s `onCancel`. The personal link does not stay in the page after the dialog closes (R-06).
4. On 404 or failure it puts the text in a `<p role="alert" data-testid="guest-link-message">` inside the section.
5. If `showModal` is missing, it does not catch the submit, so the no-script page opens.

**No-script page and host page:**
- Both use `layout()` with one `h1` and the `copyLink` block.
- The no-script page has a "Back to the organizer page" link.
- The host page's Show organizer link is `<details><summary>Show organizer link</summary>…</details>`, which works by keyboard without scripts.

## Small screens and zoom (NFR5.1)

- **The picker row** gets `.lost-link-row`: flex on wide screens, and stacked at full width below 768 px (`@media (max-width: 767px)`).
- **The dialog** reuses the existing C-04 dialog styles (`max-width: min(32rem, 100vw - 2rem)`).
- **Link inputs** reuse `.copy-link-row`, which already fits 320 px.
- **Check:** a by-hand check at 320 px and 200% zoom.
