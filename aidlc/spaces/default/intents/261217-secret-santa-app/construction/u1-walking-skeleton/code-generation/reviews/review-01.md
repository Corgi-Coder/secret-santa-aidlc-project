## Review

### Verdict
**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-18
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | test/u1/matches.test.js, test "both derangements of 3 come up about equally often" | The fairness check allows a 5% deviation over 6,000 seeded runs (about 300 off an expected 3,000, roughly 7 standard deviations), so it catches a missing derangement but not a mild bias. The real fairness guarantee rests on the reshuffle-until-valid design, which is sound, and the test is described accurately. | Optionally tighten the tolerance, for example to 2%, or add a 4-person check across all 9 derangements. | New |
| R-02 | Minor | src/server.js, main(): crash handler and shutdown | Uncaught errors call process.exit(1) without closing the store, and no SIGINT/SIGTERM handler closes the servers and the database. SQLite WAL with synchronous FULL recovers on the next open, so there is no data loss. | Optionally add a graceful shutdown that closes both listeners and the store, and record it as follow-up work for a later Unit. | New |
| R-03 | Minor | src/server.js, respondMain(): POST /o/:secret/draw has no cross-site check | The draw POST relies on the secret in the address alone, as security-design.md specifies, so a cross-site page cannot trigger it without the secret. This is consistent with the design but is a defence-in-depth gap, and the secret is the only protection. | None required. Optionally add crossSiteCheck to the draw route, which is cheap and harmless. | New |
| R-04 | Minor | src/server.js, hostAllowed()/isCrossSite() | Both compare against settings.baseUrl, which is normalised to an origin, so they work. They are correct only while Funnel forwards the public Host unchanged. The unit tests cover the allow list, but the real Funnel hop is covered only by the by-hand check in unit-test-instructions.md. | Make sure the by-hand Funnel check in unit-test-instructions.md is carried out at the skeleton checkpoint. | New |

### Summary
I found no blocking or major defects. The 129 unit tests pass, and the full coverage command passes at 98.4% line coverage against the 80% floor. User text goes through one escaping helper, and the CSP forbids inline script and style. Link secrets are 128-bit tokens, the Host allow list and cross-site checks are present, and the log redacts the segment after /o/, /p/ and /e/ and drops the query string and error text. Each change runs in a BEGIN IMMEDIATE transaction. The draw uses Fisher-Yates driven by an injected random source and reshuffles until there is a derangement, with a bounded retry. A guest's page and the organizer page never include other guests' matches. The four findings are minor hardening and test-strength points. The Unit is correct, safe and buildable on.
