## Review
### Verdict
**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-22
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u3-joining-and-entries/nfr-design/observability-design.md > Faults (NFR11.2) | The text says a thrown error is written "through `log.fault`". `src/log.js` has no `fault`; it exports `error` and `notice`, and `handleWith` in `src/server.js` calls `log.error`. | Change `log.fault` to `log.error`. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u3-joining-and-entries/nfr-design/security-design.md > Inputs line | The escaping helper is cited as `src/render.js`. It lives at `src/pages/render.js`. | Correct the path. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u3-joining-and-entries/nfr-design/security-design.md > Pattern 1 step 3 | Step 3 describes only the JSON body path. `POST /p/{secret}` ("Save changes", no scripts) and `POST /p/{secret}/withdraw` are form posts. `respondMain` today routes non-organizer POSTs through `readForm` with the TOO_LARGE_PAGE answer, and it has no `guest` branch yet. The design does not say that `guestRoute` must also handle the form path (64 KB limit, `closeConnection`), or that the `guest` branch must sit before the generic `crossSiteCheck`/`readForm` code. | Add one line to Pattern 1: form routes use `readForm`, answer TOO_LARGE_PAGE with `closeConnection`, and the `guest` branch goes before the generic branch in `respondMain`. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u3-joining-and-entries/nfr-design/security-design.md > Pattern 1 step 1 and logical-components.md > Pages row | The existing U1 routes `GET /p/{secret}` and `/welcome` use `guestFor`, which resolves only `kind === 'guest'` and so shows S7a for a removed marker. The design moves them under `guestRoute` and adds S7b, but does not say `guestFor` must be retired or made removed-aware, and a handler that kept it would reopen the gap. | State in logical-components.md that `guestFor` is replaced by the guard's `guestId`, so the old path cannot be used by U3 routes. | New |

### Summary
The design is sound and buildable. I checked its claims against the code: `inTransaction` uses `BEGIN IMMEDIATE` and is synchronous, the pragmas are as stated (WAL, FULL, `secure_delete`, `busy_timeout`), `access.resolve` returns `removed`, `removeGuest` and `revokePersonalSecret` behave as described, and `isCrossSiteFetch` is Sec-Fetch-Site only. The guard order is safe. The secret is resolved before any body is read, removed markers are answered by method, the cross-site check runs before the body, and the handler resolves again inside its transaction, so withdraw/save races give `not-found` or the redirect. Because the store is synchronous and takes the write lock first, the 20-person limit and the email check cannot interleave. No new tool or data-model element is added. The four findings are minor wording and clarity fixes. None blocks building.
