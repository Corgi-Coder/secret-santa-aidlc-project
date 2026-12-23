## Review
### Verdict
**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-22
**Iteration:** 2
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u4-draw-rules/nfr-design/security-design.md > Pattern 1; logical-components.md > Routes and Server guard rows | The design says the existing `POST /o/:secret/draw` already has `organizer: true` and so already runs through `organizerRoute`. In `src/pages/routes.js` (about line 185) that route has no `organizer`, `guest` or `crossSiteCheck` flag. It is dispatched by `respondMain` as a plain route, and the handler only checks the secret via `organizerEvent`. So today the draw POST gets no `isCrossSiteFetch` check. Logical-components then says "POST unchanged" and "Server guard: no change", so as written NFR2.2 (cross-site draw refused with no match written) would fail its own test. | Add the change to the Routes row: set `organizer: true` on the POST draw route (and give it the body handling `organizerRoute` expects, for example `body: 'none'` or form, and a handler that reads `params` only). Say so in security-design Pattern 1, and add the failing-first test: `Sec-Fetch-Site: cross-site` gives 404 and no match rows. | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u4-draw-rules/nfr-design/performance-design.md > Layout (NFR5.1) | The CSS puts `padding-bottom: 6rem` on `.organizer-page`, but no such class exists in `src/pages/render.js`, `src/pages/organizer.js` or `public/site.css`. `<main>` is `class="page-main"`. The existing `.draw-bar` is a `<section>` with its own rules (background, shadow, flex), and the design gives no z-index. The page's last content would sit behind the fixed bar, so the A11b layout requirement is not actually met. | Target a class that exists (`.page-main`, or a new class that `layout` or `renderOrganizer` is said to add). Name the file that adds it. State the z-index and that the new rules extend the existing `.draw-bar` block. | Resolved (reviewer) |
| R-03 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u4-draw-rules/nfr-design/traceability.json | `upstream_ids` lists 21 IDs. NFR11.2 and NFR11.3 exist in the nfr-requirements and are cited in observability-design.md, but are missing from `upstream_ids` and `coverage`. | Add NFR11.2 and NFR11.3 with target observability-design.md. | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u4-draw-rules/nfr-design/performance-design.md > Speed; security-design.md > Pattern 2 | `countMissingRequired` treats an answer as present when `a.text <> ''`. `matchFor` (`NO_ANSWER`) treats whitespace-only text as no answer. A guest with only spaces would be counted as answered in the warning but shown "(No answer)" to their giver. | Use `trim(a.text) <> ''`, or say that U3 trims on save so the two agree. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u4-draw-rules/nfr-design/security-design.md; reliability-design.md > Graceful degradation | The design does not say what `GET /o/:secret/draw` returns when the event is drawn or has fewer than 3 people. The functional spec says 200 with S2 in that case. | State that the GET handler reuses `organizerPage` for those states, and add a test for each. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u4-draw-rules/nfr-design/performance-design.md > Accessibility | The no-script heading is focused "by the page skip-link pattern", which is not an existing mechanism for a heading. A fixed bar can also cover a focused control (WCAG 2.4.11). The count `k` in a dialog rendered at S2 load can go stale, and the design does not say that is acceptable. | Name the actual focus mechanism (for example `autofocus`, or a small script). Add `scroll-padding-bottom` to match the bar. Record that a stale `k` is acceptable because POST re-checks. | Resolved (reviewer) |
| R-07 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u4-draw-rules/nfr-design/scalability-design.md > Pattern | The claim that requests run "in arrival order" is not strictly true. Handlers `await` the body read before the synchronous transaction, so the order of transactions follows when each body finishes. The tests, which check both orders, are sound. | Reword to "one after the other, in whichever order they reach the transaction". | Resolved (reviewer) |
| R-08 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u4-draw-rules/nfr-design/security-design.md > Pattern 1 | The draw confirmation page also receives k and n. The page is not stated to be built from the same count-only values, though Pattern 2 implies it. | Optional: state that the confirmation page uses the same count-only inputs as the dialog. | New |

> R-01 Reviewer note: Pattern 1 now marks POST draw `organizer: true, body: 'form'` and states the order (secret, cross-site check on POST only, 64 KB limit, handler). logical-components.md matches. The code confirms `organizerRoute` applies `isCrossSiteFetch` to non-GET requests, and today's draw route lacks the flag.

> R-02 Reviewer note: performance-design.md Layout adds `mainClass` on `layout()`, `.page-main--draw-bar` padding, z-index and scroll-padding. A stacked bar of about 6rem fits under 8rem. logical-components.md agrees.

> R-03 Reviewer note: traceability.json lists NFR11.2 and NFR11.3 in upstream_ids and in the coverage rows, both mapped to observability-design.md.

> R-04 Reviewer note: The count is computed in JS with `countMissingRequiredFrom` reusing `unansweredRequiredFrom`, so it uses the same trim rule. SQL TRIM is explicitly rejected.

> R-05 Reviewer note: Pattern 1 states the GET /draw responses: 200 confirmation, 200 locked organizer page, 200 too-few organizer page.

> R-06 Reviewer note: The confirmation page's focus behaviour (shared layout, nothing auto-focused, tab order) is stated. The stale count k is documented as warning-only and not refreshed.

> R-07 Reviewer note: The ordering wording is fixed and the duplicated phrase is gone.

### Summary
All seven prior findings are resolved, and the fixes introduced no new defect. One optional Minor wording gap remains, so the design is READY.
