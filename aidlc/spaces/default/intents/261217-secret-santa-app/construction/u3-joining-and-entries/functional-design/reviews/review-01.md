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
| R-01 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u3-joining-and-entries/functional-design/rules.md > BR2.4 and functional-spec.md > W4 step 3 | BR2.4 says a partly refused form answers 400. W4 says 400, or 409 when the only refusals are email-taken. The status for a mix of invalid and email-taken fields is not stated. | State one status rule in BR2.4, for example 400 if any field is invalid and 409 only when every refusal is email-taken. Make W4 match. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u3-joining-and-entries/functional-design/rules.md > BR2.1 and BR2.2 (PATCH /p/{personalSecret}/fields/{field}) | The only 404 cases named for the field save are a withdrawn entry and a deleted question. A field name that is not name, email or answer-{id}, a body with no string value, and a value over 1,000 characters have no stated answer. C1 lists only 400, 404 and 409. | Add one line: an unknown field name gives 404 not-found, and a missing or non-string value gives 400 invalid. Give the over-length answer the same 400 as the join form. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u3-joining-and-entries/functional-design/functional-spec.md > Additions to C1 | The new routes POST /p/{personalSecret}, GET and POST /p/{personalSecret}/withdraw and PATCH .../fields/{field} do not say whether the cross-site header check and the JSON content-type check apply. U1 and U2 do this per route (crossSiteCheck, the organizer guard). | State that every new /p/ route that changes data gets the cross-site check, and that PATCH requires a JSON body. Leave the wording of the checks to the security design. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u3-joining-and-entries/functional-design/rules.md > BR1.3 (organizer-mode join) | The organizer join page must show "This event is full (20 people)." on a refused join. The built organizer-mode join handler turns a non-drawn refusal into an email-field error, so the full message would appear under the email field. | Say where the full message sits on the organizer join page (page-level, no form). Say that U3 changes the handler's reason handling for full. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/construction/u3-joining-and-entries/functional-design/functional-spec.md > Edge Cases ("The organizer chose No ... shows S7b") | This changes behaviour U2 built and tested: S7a becomes S7b for the organizer's old link. The design says so, and it follows from the contract (a removed marker shows S7b). It does not list the U2 test file to update. | Name the U2 test that must change. Say that the same edit also updates the C1 or C2 note for this case. | New |

### Summary
Every U3 acceptance criterion (AC2.1.1 to AC4.4.1) maps to a testable rule. The rules match the requirements, the mockup wording and the contract: the error kinds, the 400/404/409/303 statuses and the new /p/ addresses. They also fit what U1 and U2 built. The write lock is taken before reading (BEGIN IMMEDIATE). email_key is UNIQUE and the answer pair is UNIQUE, so the simultaneous-join, same-email and save-after-withdraw cases hold. U3 adds no stored-data element, and typed text stays plain text. Q1 to Q3 are applied as answered. The findings are small gaps in status codes, input edge cases and test housekeeping, none of which need a redesign.
