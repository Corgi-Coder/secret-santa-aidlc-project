# Performance Design: U5 Links and recovery

Inputs: `construction/u5-links-and-recovery/nfr-requirements/performance-requirements.md` (NFR6.1, NFR6.2, NFR4.1, NFR4.2, NFR5.1), `construction/u5-links-and-recovery/functional-design/rules.md` (BR1.1, BR1.3, BR5.1, BR6.1), `inception/refined-mockups/interaction-spec.md` (C-02), and the code as built (`public/site.js` `copyLink`, `wireDraw`; `src/pages/render.js` `copyLink`; `src/pages/organizer.js`; `public/site.css`).

Revised 2026-12-23 after the owner's by-hand check (Q4-Q6).

## Speed (NFR6.1, NFR6.2)

| Request | Work | Expected |
|---------|------|----------|
| S2 with the link list | As built, plus `guests.listGuests()` (one query) and `access.liveGuestSecrets()` (one query), joined in memory | 20 rows, well under 1 ms |
| Live update | One S2 read every 10 s per open, visible S2 tab; parsing 20 rows in the browser | Small; nothing while hidden |
| Host page | One `SELECT` for the event, one for the organizer secret | Two reads |

- **Two queries for the list, never one per guest.** The NFR6.2 test counts store reads while rendering S2 with 20 guests.
- **Timing check.** The NFR6.1 test times 20 S2 loads and 20 `/organizer` loads with 20 guests and 20 questions.

## The live update (BR5.1, NFR6.2, NFR12.2)

`public/site.js` gains `wireLiveUpdate(doc, net, clock)`. It runs only when the page has a `[data-live-part]` element.

- **Timing.** It takes `clock = { setTimeout, clearTimeout }` and reads `doc.visibilityState`, so tests can drive it. After each check it schedules the next in 10 s. On `visibilitychange` to hidden it cancels the timer; back to visible, it checks at once and then every 10 s. Only one check runs at a time.
- **The check.** `net.fetchFn(location.pathname, { cache: 'no-store', credentials: 'same-origin', headers: { accept: 'text/html' }, signal })`, where `signal` comes from an `AbortController` that the clock aborts after 8 seconds. An aborted or hung check counts as a failure, so the next check is always scheduled (R-03).
  - 404 → `net.reload()` (the event was deleted; U2 BR6.1).
  - Another non-200 status, a thrown fetch, or an answer missing a part → nothing changes (NFR9.1).
  - 200 → parse with `net.parseHtml(text)` (in the page, `new DOMParser().parseFromString(text, 'text/html')`), then update each part.
- **Has a part changed?** For each part, the script keeps a baseline string: the browser's serialization (`outerHTML`) of the part as the server sent it. The first baseline is taken at the very start of `start()`, before any other wiring touches the page; after that it is the `outerHTML` of the part in each parsed answer that was applied. Both sides are serialized by the same browser, so quoting and entities match. A part is updated only when the new part's `outerHTML` differs from its baseline; a part skipped (focus or open dialog) keeps its old baseline so it is tried again. The live page is never compared, because scripts change it (for example "Copied") (R-04).
- **Who has joined** (`data-live-part="who-joined"`) is replaced whole. It has no controls.
- **"Lost a link?"** (`data-live-part="lost-link"`) is replaced whole. Before the swap, if focus is inside it, the script notes the row's `data-guest-id` and which control (`copy` or `field`) had focus. After the swap it focuses the same control in the row with the same `data-guest-id`, found by walking the rows and comparing `getAttribute('data-guest-id')`. If that row is gone, it focuses the section heading (`tabindex="-1"`).
- **The draw bar** (`data-live-part="draw-bar"`) is replaced whole and `wireDraw` runs on the new bar, so a new Start the draw link opens its dialog. It is skipped while its dialog is open or focus is inside the bar, and tried again at the next check. If the new bar is the drawn state (`data-draw-state="locked"`) and the current one is not, the page reloads instead.
- **Copy.** `start()` keeps wiring every `.copy-button` on the page with its own listener, as built, so no existing page or test changes. After a swap, the update runs the same wiring, `wireCopyButtons(part, nav.clipboard)`, on the new part only, so swapped rows get Copy without double-wiring any other button (R-02).

## Accessibility (NFR4.1)

**"Lost a link?" section (`data-testid="lost-link-section"`, `data-live-part="lost-link"`):**
- `<h2 id="lost-link-heading" tabindex="-1">Lost a link?</h2>`.
- With no guests: `<p data-testid="lost-link-empty">No one has joined yet.</p>`.
- Otherwise the warning `<p class="lost-link-warning" data-testid="lost-link-warning">Send each link only to that guest. If you open one yourself, you'll see who they're buying for.</p>`, then `<ol class="question-list guest-link-list" data-testid="guest-link-list">` with one `<li class="question-row guest-link-row" data-guest-id="…" data-testid="guest-link-row">` per guest. Each row holds the existing `copyLink` block with `id` and `testId` both `guest-link-<n>` (n is the row number, not the guest id), so the field, Copy and status test ids are unique per row (`guest-link-1-copy`, `guest-link-2-copy`, …), label `<name>'s personal link`, and the visible text `name (email)` above it (R-04).
- Each Copy keeps its own polite `.copy-status` region, so "Copied" is said for that row.
- The update adds no live-region text of its own. Who has joined's heading already gives the count. The draw bar keeps its `role="status"`, so a change there is read out once, as now.

## Small screens and zoom (NFR5.1)

- **Rows** reuse `.question-row` spacing and `.copy-link-row`, which already fits 320 px; long links scroll inside their read-only field.
- `.lost-link-row` (the picker's row) is removed from `site.css`.
- **Check:** by hand at 320 px and 200% zoom.

## Holiday theme (BR6.1, NFR4.1, NFR4.2)

All in `public/site.css`:

- **Colors.** The existing variables stay and are used more: `--color-red: #a4161a` and `--color-green: #1b5e3a` on headings, buttons, links and the focus outline. Two new variables: `--color-stripe-light: #ffffff`, and `--color-snow: #f3f7f4`, a pale green-grey page tint that replaces the cream `--color-bg`.
- **Candy-stripe trim.** The page header and each card (`.page-section`, `.question-row`, `dialog`) get a 6 px candy-stripe band along their top edge, drawn as a background layer, not a border: `background: repeating-linear-gradient(45deg, var(--color-red) 0 8px, var(--color-stripe-light) 8px 16px) top / 100% 6px no-repeat, var(--color-surface);` with `padding-top` increased by 6 px. Backgrounds follow `border-radius`, so the card keeps its rounded corners and its existing grey border on all sides (R-01). Where a card already sets `background`, the stripe layer is added in front of its existing color.
- **Marks before headings.** `h1::before { content: "\1F381" / ""; }` (a gift) and `.page-section > h2::before { content: "\2744" / ""; }` (a snowflake), in `--color-green`, with a small right margin. The `/ ""` gives empty alternative text, so screen readers skip them.
- **Nothing moves.** No `@keyframes`, `animation` or new `transition`, and no `url(` or `@import`. The CSP is unchanged.
- **Contrast pairs**, checked by a test that computes the WCAG ratio from the variables:
  - `--color-text`, `--color-text-muted`, `--color-red` and `--color-green` on `--color-snow` and on `--color-surface`: at least 4.5:1.
  - `--color-on-red` on `--color-red` and on `--color-green`: at least 4.5:1.
  - The red stripe against white, and the focus outline (`--color-green`) against `--color-snow` and `--color-surface`: at least 3:1.
- **Meaning not by color.** States keep their words ("Saved ✓", "Not saved: …", the disabled reason). The theme changes no wording.
