## Review

### Verdict

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-23
**Iteration:** 1
**Verdict Dictated:** no

### Prior findings

None.

### New findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | entities.md (Guest/LinkSecret, "as built"); rules.md BR1.2, BR3.1; functional-spec.md W1 step 3 | The design relies on `personalSecretFor`, `organizerSecret` and `isHostRequest` in Access as if they existed. `src/blocks/access.js` has only `createOrganizerSecret`, `createPersonalSecret`, `resolve`, `revokePersonalSecret` and `clearAll`, so all three are new work. There is no lookup of the live guest secret by guestId, and no read of the organizer secret for the start-up message. | List these three Access functions explicitly as U5 additions in the spec and entities. Add a test for each, including that a withdrawn guest returns no secret. | New |
| R-02 | Minor | rules.md BR2.1 RequestFacts; contract-summary.md C2 `isHostRequest` | The contract's `requestFacts = { remoteAddress, localAddress, forwardingHeadersPresent }`. The design uses `{ listener, remoteAddress, hostHeader, forwardingHeadersPresent }`. This matches U1's infrastructure spec but not the contract text. | Note in the spec that the C2 shape is amended (localAddress replaced by listener and hostHeader), or update the contract summary. | New |
| R-03 | Minor | rules.md BR2.2, BR2.4; src/server.js `send()` | BR2.2 says the host page "sends no Referer". `send()` adds `Referrer-Policy: no-referrer` only for paths starting `/o/`, `/p/` or `/deleted/`, so `/organizer` would not get it. `Cache-Control: no-store` is already applied to HTML. The page embeds the organizer secret in its HTML. | Say that `/organizer` is added to the secret-carrying path set in `send()` (or that the host handler sets the header), and test it. | New |
| R-04 | Minor | mockups.md S2 state "Opened from the hosting computer without a link"; rules.md BR2.2 | The mockup shows the full S2 with a notice at the top. Q1 = A chose a short separate page. This is a valid owner decision, but the design does not say it deviates from the mockup, and AC6.2.1 reads "the organizer page opens". | Record the deviation in the spec ("Differences from mockups"). Note that AC6.2.1 is met by the short page plus the link to S2. | New |
| R-05 | Minor | rules.md BR1.3; interaction-spec.md C-04, C-06 | NFR4 details for the new dialog and alerts are thin. It does not say the dialog reuses the native `<dialog>` with `showModal`, as `wireDialog` in `public/site.js` does, that the heading names the dialog, or that the alert and the "Copied ✓" text are announced (`role="alert"` or a live region). The no-script path is well covered. | Add one line to BR1.3: native modal dialog labelled by its heading, the alert in a `role="alert"` region, the Copy confirmation in a live region. Add a keyboard test for open, Escape, and focus return. | New |
| R-06 | Minor | functional-spec.md W3 step 1; rules.md BR2.1 | The Host check uses the port from `SANTA_HOST_PORT`. If a different port was requested (for example 0 in tests), the check must use the actual bound port, as `mainPort()` does in `src/server.js`. | State that the host port is read from the bound address, as `mainPort()` is. Use this in the BR4.1 tests. | New |

### Summary

The design is implementable and the host check is sound. Four independent conditions must all hold: the host-only listener, a loopback remote address, an exact Host of `127.0.0.1:<SANTA_HOST_PORT>` or `localhost:<SANTA_HOST_PORT>`, and no forwarding or `Tailscale-` header. The main listener has no `/organizer` route, so a guest arriving through Funnel gets the shared not-found page. All five acceptance criteria (AC6.1.1-AC6.1.3, AC6.2.1, AC6.2.2) map to rules, and secrecy (NFR1, NFR2, NFR11) is handled. The six findings are Minor accuracy and completeness gaps and none blocks implementation.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
