# Performance Requirements: U1 Walking skeleton

Inputs: `inception/requirements-analysis/requirements.md` (NFR4-NFR6), `tech-stack-decisions.md`, `inception/refined-mockups/` (responsive rules, accessibility checklist).

| ID | Requirement | Measure |
|----|-------------|---------|
| NFR6.1 | With 20 guests stored and a finished draw, 95% of page requests answer within 1 second, measured at the host | Test: 100 mixed requests (S2, S3, S6, join) against the running app; the 95th slowest is under 1,000 ms |
| NFR6.2 | The draw for 20 people completes, stored and locked, within 1 second | Test, with the secure random source |
| NFR6.3 | Each page is one HTML response plus one stylesheet and one script, each under 50 KB; no outside requests | Test on sizes; code review |
| NFR4.1 | Pages use native form controls and buttons with visible labels, a skip link first and a visible focus; status is never colour alone; errors are text tied to fields (accessibility-checklist.md) | Request tests check labels, the skip link, the error summary and `aria-live` on the Copy status; by-hand keyboard pass in the done-check |
| NFR4.2 | Every page works at 200% zoom with no lost content | By-hand check in the done-check |
| NFR5.1 | Pages work in current Chrome, Edge, Firefox and Safari and at 320 px wide with no sideways scrolling; everything works without the page script | By-hand phone check (the skeleton's other-device check); request tests confirm forms work with plain posts |

Resource limits: the app is one process on the owner's computer; with at most 20 guests the data file stays well under 1 MB.
