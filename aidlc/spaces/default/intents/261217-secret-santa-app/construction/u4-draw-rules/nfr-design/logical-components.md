# Logical Components: U4 Draw rules

Inputs: the other files in this folder, `construction/u4-draw-rules/functional-design/functional-spec.md` and the code as built.

| Component | File | Change in U4 | Requirement IDs |
|-----------|------|--------------|-----------------|
| Draw rules (pure) | `src/logic/draw-rules.js` (new) | Minimum of 3, too-few text, bar state, ready text, missing-answers text, confirmation text | NFR12.2, NFR1.2 |
| Draw block | `src/blocks/draw.js` | Uses the minimum and message from draw-rules | NFR7.2 |
| Guests block and question logic | `src/blocks/guests.js`, `src/logic/questions.js` | `countMissingRequired()`: one answers query, then pure `countMissingRequiredFrom`; returns an integer | NFR6.2, NFR1.2 |
| Organizer page | `src/pages/organizer.js` (passes `mainClass`) | Bar with three states, live region, `aria-describedby`; "Start the draw?" dialog with the warning | NFR4.1, NFR1.1, NFR3.1 |
| Draw confirmation page | `src/pages/draw-confirm.js` (new) | No-script page with the same text | NFR4.1, NFR3.1 |
| Routes | `src/pages/routes.js` | `GET /o/:secret/draw` (organizer route, new); `POST /o/:secret/draw` gains `organizer: true` (fixes U1 missing cross-site check) | NFR2.1, NFR2.3, NFR9.1 |
| Server guard | `src/server.js` | No change: `organizerRoute` covers both once marked | NFR2.2 |
| Page script | `public/site.js` | `wireDraw`: link click opens the dialog, via `wireDialog` | NFR4.1 |
| Styles and layout | `public/site.css`, `src/pages/render.js` | Fixed bar at min-height 480 px with z-index, padding and scroll padding on `.page-main--draw-bar`, mobile stacking; `layout()` gains an optional `mainClass` | NFR5.1 |
| Tests | `test/u4/` (new), `test/u1/draw.test.js` (minimum 2 → 3) | Unit, request, ordering and fault tests | NFR12.1, NFR10.1-NFR10.3, NFR7.1, NFR7.2, NFR11.2, NFR11.3 |

No new package, process or stored field (NFR13.1, NFR8.1).
