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
| R-01 | Major | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u1-walking-skeleton/functional-design/functional-spec.md > WF2 Create the event | entities.md says at most one Event exists, but WF2 never says what POST /events or GET / does when an event already exists. U2 owns the friendly message (S8), so U1 as written would allow a second Event, break the "one event" constraint and leave the organizer secret ambiguous. | Add a step to WF2 and a rule: if an Event exists, POST /events creates nothing and answers with a plain refusal (U2 later replaces it with S8). Add the check inside the BR1.3 transaction. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u1-walking-skeleton/functional-design/rules.md > BR4.2 and functional-spec.md > WF6 computeMatches | The repeat-until-derangement loop never ends if a test passes a fixed random source that keeps returning the identity order. | State a termination rule: either test sources must be able to produce a non-identity order, or the function stops after a fixed number of tries with an error. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u1-walking-skeleton/functional-design/functional-spec.md > WF2 step 3 | The take-part choice is required, but no message is given when neither Yes nor No is chosen. | Add the exact field message from the refined mockups, or name it as a tracked gap. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u1-walking-skeleton/functional-design/functional-spec.md > WF1 and BR2.4 | The public base address format is not checked (scheme, host, trailing slash). A value such as "localhost:3000" would give broken links without any start-up failure. | Say the base address must start with http:// or https://, and define how a trailing slash is handled. Refuse to start if it is not valid. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u1-walking-skeleton/functional-design/functional-spec.md > WF4, entities.md > Guest | The 20-guest cap is an entity constraint but no U1 rule enforces it, and a join with invalid input after the draw returns 400 rather than 409 because validation runs before the status check. | Record who owns the cap until U3. Either put the status check before validation or record the ordering as intended. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u1-walking-skeleton/functional-design/functional-spec.md > WF2 and Event.organizerTakesPart | An organizer who answers Yes is stored but not made a Guest, so the draw leaves them out. Nothing on S2 tells them to join through the event link. | Add a one-line S2 note for organizerTakesPart = yes that tells them to join through the event link, or record the gap for U2. | New |

### Summary
The design is implementable and traces cleanly to U1's stories. The derangement, transactions, link-kind rules and base-address handling are well specified. One Major gap remains, the undefined behaviour when an event already exists. The other findings are minor clarifications. That is within the READY threshold of at most two Major findings.
