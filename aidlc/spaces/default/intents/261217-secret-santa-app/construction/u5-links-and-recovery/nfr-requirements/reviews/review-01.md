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
| R-01 | Major | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u5-links-and-recovery/nfr-requirements/security-requirements.md > NFR2.2 (also functional-design/rules.md BR1.2) | NFR2.2 says both lookup addresses "run through `organizerRoute`, so a request whose `Sec-Fetch-Site` is present and not `same-origin` or `none` is refused". In the built code (`src/server.js`, `organizerRoute`) the cross-site check runs only when `req.method !== 'GET'`, and both lookups are GET. As written, a developer who just reuses `organizerRoute` gets no cross-site refusal, and the NFR2.2 test (`Sec-Fetch-Site: cross-site` gets 404) fails. Applying the check to every GET under `/o/` would break the organizer opening S2 from a link in a message app, which arrives as a cross-site top-level navigation. | Reword NFR2.2 so it states the change: the two lookup routes (and only those) are marked to refuse a cross-site `Sec-Fetch-Site` on GET, for example by a route flag read by `organizerRoute`. Add a test that S2 still opens with `Sec-Fetch-Site: cross-site`. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u5-links-and-recovery/nfr-requirements/reliability-requirements.md > NFR7.2 | The check "the database file's change counter is the same before and after 10 lookups" cannot detect a write. `src/store.js` runs `PRAGMA journal_mode = WAL`, and in WAL mode writes go to the `-wal` file and do not touch the main file's change counter until a checkpoint. The test would pass even if a lookup wrote. The "no write transaction" half also needs a concrete handle, because `inTransaction` uses `BEGIN IMMEDIATE`. | Replace the check with something that sees writes under WAL: for example a store wrapper that counts `run` and `inTransaction` calls and expects zero during lookups, or compare row counts and the `-wal` file size. State that the lookups use `get` or `all` only. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u5-links-and-recovery/nfr-requirements/security-requirements.md > NFR2.3 (and rules.md BR2.4 vs NFR2.5) | NFR2.3 says every other case gets S7a, "byte for byte" the unknown-address page, but NFR2.5 and BR2.4 serve `/site.css` and `/site.js` on the host listener without the `isHostRequest` check, with no stated reason. NFR2.3 also says "the five BR4.1 cases" are request tests, but BR4.1 cases 4 (equal ports) and 5 (a by-hand Funnel check) are not request tests. The forwarding-header list leaves out `Via` and other common proxy headers. The Host check carries the real protection, so none of this opens a leak. | Say in NFR2.5 that the two static files hold no data and so skip the host check. Say that NFR2.3's tests are BR4.1 cases 1 to 3 plus the header and Host variants. Optionally add `Via` to the forwarding-header list. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u5-links-and-recovery/nfr-requirements/scalability-requirements.md > NFR10.1, NFR10.2 and performance-requirements.md > NFR6.2 | The "sent together" tests cannot exercise a real race. The server is one Node process with synchronous `node:sqlite`, so each request runs in one turn. What matters is that the lookup reads the guest and the live secret in the same synchronous turn (NFR6.2 says "one query for the guest and one for their live secret"). Nothing requires that. A lookup that awaited between the two queries could mix old and new state. | Add to NFR10.1 that the guest and secret reads happen with no `await` between them, or in one query, and check that in code review. Treat the repeated-20-times test as a smoke test. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u5-links-and-recovery/nfr-requirements/observability-requirements.md > NFR11.2 | The organizer link now goes to standard output at every start, and the requirement relies on stdout being "the owner's own window". `start-santa.example.ps1` does not redirect output today, but nothing asks that it stay so. If the owner later redirects or captures the console (a service wrapper, `> run.log`), the organizer secret lands in a file, against NFR11. | Add one line to NFR11.2 or the README requirement: the start-up output is not to be redirected to a file or service log. Record the reason (the organizer link is printed). | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| traceability.json cross-check | NFR1 to NFR13 all mapped; every target ID (NFR1.1 to NFR13.1) exists in a file of this folder | No broken cross-references. NFR4.1 and NFR5.1 sit in performance-requirements.md, which is acceptable. |
| Code check against `src/` | `organizerRoute` checks cross-site for non-GET only; WAL journal mode; `redactPath` already replaces the `/o/` secret and drops the query string; `carriesSecret` does not yet cover `/organizer` (NFR2.6 says it is extended); CSP has `frame-ancestors 'none'`; the host listener answers S7a only today | R-01 and R-02 come from this. The log redaction, the CSP and the planned `/organizer` header extension support the leak-path claims. |

### Summary
The security requirements close the main routes by which a secret could reach the wrong person. The host check uses the listener, remote address, exact Host and forwarding headers. The lookups are secret-first, with `no-store` and `no-referrer`, and the existing log redaction covers `/o/` paths and drops queries. One Major remains: NFR2.2 claims a cross-site GET refusal that the existing `organizerRoute` does not perform, so it needs rewording to state the code change. With that one Major and four Minor findings, a developer can build from this document.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
