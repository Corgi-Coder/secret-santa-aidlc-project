# Performance Design: U2 Event setup

Inputs: `construction/u2-event-setup/nfr-requirements/performance-requirements.md` (NFR4.1, NFR5.1, NFR6.1-NFR6.3), `functional-design/functional-spec.md` (W2-W6) and U1's performance design (one SQLite connection, prepared statements, server-built HTML).

## Budgets

| Path | Work | Target |
|------|------|--------|
| S2 load | resolve secret; read event; one names query; one questions query; organizer-guest lookup; render | 95% under 1 s with 20 guests and 20 questions (NFR6.1); expected a few milliseconds |
| Each autosave | resolve; one short write transaction; small JSON answer | 95% under 1 s (NFR6.1) |
| Delete event | one transaction; compaction; checkpoint; up to a few file removals | under 5 s (NFR6.2) |

## Choices

- **Queries (NFR6.3)**: `listNames` selects only `name, joined_at` for all guests in one prepared statement; ordering is done in code with one `Intl.Collator('und', { sensitivity: 'base' })` made once at start-up, then join time. Questions are read once ordered by position. No per-row queries.
- **Autosave on leaving a field**: one request per field left, never per keystroke; the script skips the request when the value is unchanged since the last saved value.
- **No caching**: the data is small and must be current (Cache-Control: no-store on organizer pages). Caching would add stale-data risk for no gain.
- **Compaction cost**: `VACUUM` on a database with one event and 20 guests rewrites well under a megabyte.
- **Front end (NFR4.1, NFR5.1)**: no new files; `site.js` grows by the editor, dialogs and autosave; `site.css` adds wrapping for long names and wording (`overflow-wrap: anywhere`) and a single-column question row under 480 px. Status messages sit in one `aria-live="polite"` region per section; status is shown with text and an icon, never colour alone. Dialogs use native `<dialog>` with `showModal()`, which keeps focus inside; on close, focus returns to the opening button.

## Measurement

A request-level test seeds 20 guests and 20 questions, runs 100 S2 loads and 100 saves, and checks the 95th percentile against 1 second (NFR6.1); a second test times the full delete with three backup copies (NFR6.2). The 320-pixel and keyboard checks are by hand.
