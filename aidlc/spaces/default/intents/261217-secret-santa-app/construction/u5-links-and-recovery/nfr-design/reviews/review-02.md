## Review

### Verdict

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-23
**Iteration:** 1
**Verdict Dictated:** no

### Prior findings

None.

### New findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u5-links-and-recovery/nfr-design/performance-design.md > Holiday theme > Candy-stripe trim | The design says each card gets a 6 px top border drawn with `border-image: repeating-linear-gradient(...) 1` and "keeps its existing grey side borders". That cannot happen. `border-image` replaces the whole border box on all four sides, so the side and bottom borders (currently 2 px `--color-border` on `.question-row`, 3 px red on the dialog) would be painted from the gradient slices, or vanish if the side image widths are set to 0. `border-image` also ignores `border-radius`, so the top corners of the rounded `.page-section`, `.question-row` and `dialog` cards would be square against rounded sides. As written, a developer would get a different look from the one described and approved. | Replace the border-image trim with something that touches only the top edge and respects the radius. For example, a `::before` strip with `background: repeating-linear-gradient(...)` clipped by `overflow: hidden` and the card's radius, or a top-only `background-image` on the card. State which one, and say how the 6 px strip sits with the existing borders on `.page-section`, `.question-row`, `dialog` and the page header. | Open |
| R-02 | Major | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u5-links-and-recovery/nfr-design/performance-design.md > The live update > Copy; logical-components.md > Page script | `start()` currently adds a click listener to each `.copy-button`. The design replaces that with one delegated listener on `main`, but it never says the existing tests change. `test/u1/site-js.test.js` ("start wires every form, every Copy button...") builds a fake doc that only maps `.copy-button` and calls `copy.button.listeners.click[0]()`. It has no `main` element, and a document with no `main` would throw or silently skip the wiring. Every `start(...)` caller in the u2, u3, u4 and u5 site-js tests builds a similar fake document. The real Copy buttons on S2, S4 and the host page are all inside `<main id="main">` (`render.js` line 62), so the delegation itself is sound. Without a stated plan, though, the done-check turns red. The team rule is to change existing tests only when their requirement changed. | Say in the design that the u1 `start` test is rewritten to dispatch a click through `main` (and name the other `start` tests that need a `main` stub). Also say how `start` behaves when there is no `main`: fall back to `doc`, or guard the lookup. | Open |
| R-03 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u5-links-and-recovery/nfr-design/performance-design.md > The live update > Timing | "Only one check runs at a time" is kept with an in-flight flag, but the fetch has no timeout or `AbortController`. A request that hangs after the laptop sleeps or the Funnel drops leaves the flag set, and the page never updates again until it is reloaded. The unreliable Funnel path is exactly where this will happen. | Add a per-check timeout (for example 8 s via `AbortController`) that clears the in-flight flag, and test it with the injected clock. | Open |
| R-04 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u5-links-and-recovery/nfr-design/performance-design.md > The live update > Has a part changed?; Accessibility | Two details are under-specified. (1) The baseline "from the page's first load" must be captured from the live DOM before any wiring and must not be advanced when a part's swap is skipped (draw bar with dialog or focus), or the skipped change is lost. (2) Each row reuses `copyLink`, which builds `data-testid="${testId}-copy"`. The design does not give a per-row test id, so every row would get the same one. | State the baseline rule (capture at start, update only on an actual swap). Give each row a distinct test id, for example `guest-link-<n>`. | Open |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| WCAG contrast computed from the named hex values | #2b2b2b on #f3f7f4 13.09, on #ffffff 14.16. #5a5a5a on #f3f7f4 6.38, on #ffffff 6.90. #a4161a on #f3f7f4 7.17, on #ffffff 7.75. #1b5e3a on #f3f7f4 7.17, on #ffffff 7.75. White on #a4161a and on #1b5e3a 7.75. Red stripe against white 7.75. | Every claimed pair meets its target (4.5:1 for text, 3:1 for non-text). No contrast finding. |
| Security and CSP review | `DOMParser` plus `importNode` and `replaceWith` find parts by fixed selectors and read `data-guest-id` with `getAttribute`, so no markup or selector is built from user text. The CSS uses no `url(` or `@import`, and gradients are not blocked by `style-src 'self'`. | Sound. Browsers without support for the `content: "x" / ""` alt-text form drop that whole declaration, so the marks just do not show. That degrade is safe. |
| Link source (`src/blocks/access.js`) | Removed guests have `kind='removed'`, so `WHERE kind='guest'` gives only live secrets. | `liveGuestSecrets()` is implementable as written. |

### Summary

The live-update design, the security patterns and the contrast figures hold up. Two design statements will not work as written. The candy-stripe `border-image` cannot leave the side borders grey or keep the rounded corners, and the delegated Copy listener breaks existing `start` tests that the design does not mention. Fix both, and add the fetch timeout, before this is ready.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
