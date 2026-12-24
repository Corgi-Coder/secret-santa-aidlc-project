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
|----|----------|----------|---------|-----------------|--------|
| R-01 | Major | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u5-links-and-recovery/functional-design/rules.md > BR5.1 logic; functional-spec.md > W2 | The design says the page replaces the "Lost a link?" section and the draw bar, but never says how the behaviour attached to them is restored. In public/site.js, `start()` attaches the Copy click handlers once at load, and `wireDraw` attaches the Start the draw link and its confirm dialog once at load. Swapped-in parts are new elements with no handlers. Copy would then do nothing on rows that arrive or change after load. A newly ready Start the draw link would follow its no-script confirmation address instead of opening the dialog. Row-level "Copied" text would also be wiped by a swap. | State in BR5.1 and W2 that, after each swap, the handlers for the replaced part are attached again (Copy on the list rows, `wireDraw` for the draw bar). Alternatively, specify delegated handlers on a stable ancestor. Add acceptance tests for pressing Copy on a row added by an update, and for opening the Start the draw dialog after the draw bar went from too-few to ready through an update. State what happens to a live-region message when its part is swapped. | Open |
| R-02 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u5-links-and-recovery/functional-design/rules.md > BR5.1 focus rule; functional-spec.md > Edge Cases "pressing Copy" | A section is skipped whenever keyboard focus is inside it. After the organizer presses Copy, focus stays on that Copy button, so the whole list is skipped at every check until focus moves elsewhere. New guests or withdrawals then never appear while the organizer sits on the page, which is the complaint behind Q4. Only "retried at the next check" is stated, with no bound. | Define a bound. For example, treat focus on a Copy button as not blocking once its "Copied" message has had a few seconds, or update the section while keeping focus on the same row's button. Say which part is chosen. Only a text field being edited, or an open dialog, should block a swap indefinitely. | Open |
| R-03 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u5-links-and-recovery/functional-design/rules.md > BR1.2 logic; functional-spec.md > Changes to C1 | BR1.2 says S2 passes "the cross-site check, as for every /o/ address". In src/server.js `organizerRoute`, GET routes skip that check unless the route sets `crossSiteGet`, so S2 deliberately opens from a link in another app. The removed link routes were the only ones that set `crossSiteGet`. Nothing says what happens to that flag, its code or its tests. The published claim also does not match the code. | Correct BR1.2 to say that S2 GET is not cross-site-checked, and why: the response is not readable cross-origin and the page is never cached or sent as a Referer. State whether the unused `crossSiteGet` branch in `organizerRoute` and its tests are removed or kept, and list that in the code-change notes. | Open |
| R-04 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u5-links-and-recovery/functional-design/functional-spec.md > W2 and rules.md > BR5.1 | The three replaced parts are named only in prose. Today the Who has joined section, the Lost a link? section and the draw bar have different hooks (a bare `<section>` for Who has joined, `data-testid` values for the others). The design does not say how the script finds each part in the fetched page, or how it compares "changed". An implementer must invent the hook, and the Who has joined section may be matched wrongly. | Name a stable hook for each of the three parts, for example an id or `data-live-part` on each section. Say that the comparison is on the server-rendered markup of that part. | Open |

### Summary

The revision is consistent with the upstream stories and requirements. Q5 and Q6 are honoured, the picker route and its no-script page are cleanly removed, and the new design is compatible with the CSP `default-src 'self'` because the theme is CSS only. It is not yet implementable without guessing: the live update replaces parts whose click handlers are attached once at load. The design never says they are restored, so Copy and the Start the draw dialog would break after the first swap (R-01). The focus rule can also freeze the list indefinitely after a Copy press (R-02). The cross-site claim in BR1.2 does not match the server (R-03), and the hooks for the swapped parts are unspecified (R-04).

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
