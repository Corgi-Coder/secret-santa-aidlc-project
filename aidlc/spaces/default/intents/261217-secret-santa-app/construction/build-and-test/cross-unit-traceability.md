# Cross-Unit Traceability: Secret Santa app

Source: `aidlc engine sensor-traceability --stage build-and-test`, run 2026-12-23.

**Verdict: PASS.** All 112 requirements and acceptance criteria are covered. Nothing is uncovered or handed off unbuilt. Every acceptance criterion names the Unit and the test file that builds it. Each requirement (`FR`) is covered through its acceptance criteria.

Where a check ran: every test runs in Node. Page-script behaviour is checked with a fake document in Node, not a real browser (see test-results.md, Target Verification Matrix).

| ID | Coverage | Through | Built in (Unit: test file) |
|----|----------|---------|----------------------------|
| FR1.1 | Covered | through AC1.1.1, AC1.1.2, AC1.1.3, AC1.1.4 |  |
| FR1.2 | Covered | through AC1.2.1, AC1.2.2, AC1.2.3, AC1.2.4 |  |
| FR1.3 | Covered | through AC1.3.1, AC1.3.2 |  |
| FR2.1 | Covered | through AC1.4.1, AC1.4.2 |  |
| FR2.2 | Covered | through AC1.5.1, AC1.5.2, AC1.5.3, AC1.5.4, AC1.5.5 |  |
| FR2.3 | Covered | through AC1.6.1, AC1.6.2, AC1.6.3 |  |
| FR2.4 | Covered | through AC1.7.1, AC1.7.2, AC1.7.3 |  |
| FR2.5 | Covered | through AC6.2.1, AC6.2.2 |  |
| FR2.6 | Covered | through AC6.3.1, AC6.3.2, AC6.3.3 |  |
| FR3.1 | Covered | through AC2.1.1, AC2.1.2 |  |
| FR3.2 | Covered | through AC2.2.1, AC2.2.2, AC2.2.3, AC2.2.4, AC2.2.5, AC2.2.6 |  |
| FR3.3 | Covered | through AC2.3.1, AC2.3.2 |  |
| FR3.4 | Covered | through AC2.4.1, AC2.4.2, AC2.4.3 |  |
| FR3.5 | Covered | through AC2.5.1, AC2.5.2 |  |
| FR3.6 | Covered | through AC2.6.1 |  |
| FR4.1 | Covered | through AC3.1.1, AC3.1.2, AC3.1.3 |  |
| FR4.2 | Covered | through AC3.2.1, AC3.2.2, AC3.2.3, AC3.2.4 |  |
| FR5.1 | Covered | through AC4.1.1, AC4.1.2 |  |
| FR5.2 | Covered | through AC4.2.1, AC4.2.2, AC4.2.3 |  |
| FR5.3 | Covered | through AC4.3.1, AC4.3.2, AC4.3.3, AC4.3.4 |  |
| FR5.4 | Covered | through AC4.3.1, AC4.3.2, AC4.3.3, AC4.3.4 |  |
| FR5.5 | Covered | through AC4.4.1, AC4.4.2, AC1.4.1, AC1.4.2, AC2.6.1, AC3.1.1, AC3.1.2, AC3.1.3 |  |
| FR5.6 | Covered | through AC4.5.1, AC4.5.2 |  |
| FR6.1 | Covered | through AC5.1.1, AC5.1.2, AC5.1.3, AC5.1.4 |  |
| FR6.2 | Covered | through AC5.1.1, AC5.1.2, AC5.1.3, AC5.1.4 |  |
| FR7.1 | Covered | through AC6.1.1, AC6.1.2, AC6.1.3 |  |
| FR8.1 | Covered | through AC6.4.1 |  |
| NFR1 | Covered | through u1-walking-skeleton: NFR1.1, u1-walking-skeleton: NFR1.2, u2-event-setup: NFR1.1, u2-event-setup: NFR1.2, u3-joining-and-entries: NFR1.1, u3-joining-and-entries: NFR1.2, u3-joining-and-entries: NFR1.3, u4-draw-rules: NFR1.1, u4-draw-rules: NFR1.2, u5-links-and-recovery: NFR1.1, u5-links-and-recovery: NFR1.2 |  |
| NFR2 | Covered | through u1-walking-skeleton: NFR2.1, u1-walking-skeleton: NFR2.2, u1-walking-skeleton: NFR2.3, u1-walking-skeleton: NFR2.4, u1-walking-skeleton: NFR2.5, u2-event-setup: NFR2.1, u2-event-setup: NFR2.2, u2-event-setup: NFR2.3, u2-event-setup: NFR2.4, u2-event-setup: NFR2.5, u2-event-setup: NFR2.6, u3-joining-and-entries: NFR2.1, u3-joining-and-entries: NFR2.2, u3-joining-and-entries: NFR2.3, u3-joining-and-entries: NFR2.4, u3-joining-and-entries: NFR2.5, u4-draw-rules: NFR2.1, u4-draw-rules: NFR2.2, u4-draw-rules: NFR2.3, u5-links-and-recovery: NFR2.1, u5-links-and-recovery: NFR2.2, u5-links-and-recovery: NFR2.3, u5-links-and-recovery: NFR2.4, u5-links-and-recovery: NFR2.5, u5-links-and-recovery: NFR2.6 |  |
| NFR3 | Covered | through u1-walking-skeleton: NFR3.1, u1-walking-skeleton: NFR3.2, u1-walking-skeleton: NFR3.3, u2-event-setup: NFR3.1, u2-event-setup: NFR3.2, u3-joining-and-entries: NFR3.1, u3-joining-and-entries: NFR3.2, u4-draw-rules: NFR3.1, u5-links-and-recovery: NFR3.1 |  |
| NFR4 | Covered | through u1-walking-skeleton: NFR4.1, u1-walking-skeleton: NFR4.2, u2-event-setup: NFR4.1, u3-joining-and-entries: NFR4.1, u4-draw-rules: NFR4.1, u5-links-and-recovery: NFR4.1 |  |
| NFR5 | Covered | through u1-walking-skeleton: NFR5.1, u2-event-setup: NFR5.1, u3-joining-and-entries: NFR5.1, u4-draw-rules: NFR5.1, u5-links-and-recovery: NFR5.1 |  |
| NFR6 | Covered | through u1-walking-skeleton: NFR6.1, u1-walking-skeleton: NFR6.2, u1-walking-skeleton: NFR6.3, u2-event-setup: NFR6.1, u2-event-setup: NFR6.2, u2-event-setup: NFR6.3, u3-joining-and-entries: NFR6.1, u3-joining-and-entries: NFR6.2, u3-joining-and-entries: NFR6.3, u4-draw-rules: NFR6.1, u4-draw-rules: NFR6.2, u5-links-and-recovery: NFR6.1, u5-links-and-recovery: NFR6.2 |  |
| NFR7 | Covered | through u1-walking-skeleton: NFR7.3, u1-walking-skeleton: NFR7.1, u1-walking-skeleton: NFR7.2, u1-walking-skeleton: NFR7.4, u1-walking-skeleton: NFR7.5, u1-walking-skeleton: NFR7.6, u2-event-setup: NFR7.1, u2-event-setup: NFR7.2, u2-event-setup: NFR7.3, u2-event-setup: NFR7.4, u2-event-setup: NFR7.5, u3-joining-and-entries: NFR7.1, u3-joining-and-entries: NFR7.2, u3-joining-and-entries: NFR7.3, u3-joining-and-entries: NFR7.4, u4-draw-rules: NFR7.1, u4-draw-rules: NFR7.2, u5-links-and-recovery: NFR7.1, u5-links-and-recovery: NFR7.2 |  |
| NFR8 | Covered | through u1-walking-skeleton: NFR8.1, u2-event-setup: NFR8.1, u2-event-setup: NFR8.2, u3-joining-and-entries: NFR8.1, u4-draw-rules: NFR8.1, u5-links-and-recovery: NFR8.1 |  |
| NFR9 | Covered | through u1-walking-skeleton: NFR9.1, u1-walking-skeleton: NFR9.2, u2-event-setup: NFR9.2, u2-event-setup: NFR9.1, u3-joining-and-entries: NFR9.1, u4-draw-rules: NFR9.1, u5-links-and-recovery: NFR9.1 |  |
| NFR10 | Covered | through u1-walking-skeleton: NFR10.1, u1-walking-skeleton: NFR10.2, u1-walking-skeleton: NFR10.3, u1-walking-skeleton: NFR10.4, u2-event-setup: NFR10.1, u2-event-setup: NFR10.2, u2-event-setup: NFR10.3, u2-event-setup: NFR10.4, u3-joining-and-entries: NFR10.1, u3-joining-and-entries: NFR10.2, u3-joining-and-entries: NFR10.3, u3-joining-and-entries: NFR10.4, u4-draw-rules: NFR10.1, u4-draw-rules: NFR10.2, u4-draw-rules: NFR10.3, u5-links-and-recovery: NFR10.1, u5-links-and-recovery: NFR10.2 |  |
| NFR11 | Covered | through u1-walking-skeleton: NFR11.1, u2-event-setup: NFR11.1, u2-event-setup: NFR11.4, u2-event-setup: NFR11.2, u2-event-setup: NFR11.3, u3-joining-and-entries: NFR11.1, u4-draw-rules: NFR11.1, u5-links-and-recovery: NFR11.1 |  |
| NFR12 | Covered | through u1-walking-skeleton: NFR12.1, u1-walking-skeleton: NFR12.2, u1-walking-skeleton: NFR12.3, u2-event-setup: NFR12.1, u2-event-setup: NFR12.2, u3-joining-and-entries: NFR12.1, u3-joining-and-entries: NFR12.2, u4-draw-rules: NFR12.1, u4-draw-rules: NFR12.2, u5-links-and-recovery: NFR12.1, u5-links-and-recovery: NFR12.2 |  |
| NFR13 | Covered | through u1-walking-skeleton: NFR13.1, u2-event-setup: NFR13.1, u3-joining-and-entries: NFR13.1, u4-draw-rules: NFR13.1, u5-links-and-recovery: NFR13.1 |  |
| AC1.1.1 | Covered |  | u1-walking-skeleton: test/u1/create-event.test.js |
| AC1.1.2 | Covered |  | u1-walking-skeleton: test/u1/create-event.test.js |
| AC1.1.3 | Covered |  | u1-walking-skeleton: test/u1/create-event.test.js |
| AC1.1.4 | Covered |  | u1-walking-skeleton: test/u1/security.test.js |
| AC1.2.1 | Covered |  | u1-walking-skeleton: test/u1/create-event.test.js |
| AC1.2.2 | Covered |  | u1-walking-skeleton: test/u1/site-js.test.js |
| AC1.2.3 | Covered |  | u1-walking-skeleton: test/u1/access.test.js |
| AC1.2.4 | Covered |  | u1-walking-skeleton: test/u1/access.test.js |
| AC1.3.1 | Covered |  | u2-event-setup: test/u2/start-page.test.js |
| AC1.3.2 | Covered |  | u2-event-setup: test/u2/start-page.test.js |
| AC1.4.1 | Covered |  | u2-event-setup: test/u2/expectations.test.js |
| AC1.4.2 | Covered |  | u2-event-setup: test/u2/expectations.test.js |
| AC1.5.1 | Covered |  | u2-event-setup: test/u2/questions-api.test.js |
| AC1.5.2 | Covered |  | u2-event-setup: test/u2/questions-api.test.js |
| AC1.5.3 | Covered |  | u2-event-setup: test/u2/site-js-organizer.test.js |
| AC1.5.4 | Covered |  | u2-event-setup: test/u2/questions-api.test.js |
| AC1.5.5 | Covered |  | u2-event-setup: test/u2/questions-api.test.js |
| AC1.6.1 | Covered |  | u2-event-setup: test/u2/who-joined.test.js |
| AC1.6.2 | Covered |  | u2-event-setup: test/u2/who-joined.test.js |
| AC1.6.3 | Covered |  | u2-event-setup: test/u2/who-joined.test.js |
| AC1.7.1 | Covered |  | u2-event-setup: test/u2/take-part.test.js |
| AC1.7.2 | Covered |  | u2-event-setup: test/u2/take-part.test.js |
| AC1.7.3 | Covered |  | u2-event-setup: test/u2/take-part.test.js |
| AC2.1.1 | Covered |  | u3-joining-and-entries: test/u3/event-page.test.js |
| AC2.1.2 | Covered |  | u3-joining-and-entries: public/site.css |
| AC2.2.1 | Covered |  | u1-walking-skeleton: test/u1/join.test.js |
| AC2.2.2 | Covered |  | u1-walking-skeleton: test/u1/join.test.js |
| AC2.2.3 | Covered |  | u1-walking-skeleton: test/u1/guests.test.js |
| AC2.2.4 | Covered |  | u1-walking-skeleton: test/u1/security.test.js |
| AC2.2.5 | Covered |  | u1-walking-skeleton: test/u1/join.test.js |
| AC2.2.6 | Covered |  | u1-walking-skeleton: test/u1/site-js.test.js |
| AC2.3.1 | Covered |  | u3-joining-and-entries: test/u3/join-rules.test.js |
| AC2.3.2 | Covered |  | u3-joining-and-entries: test/u3/join-rules.test.js |
| AC2.4.1 | Covered |  | u1-walking-skeleton: test/u1/join.test.js |
| AC2.4.2 | Covered |  | u1-walking-skeleton: test/u1/site-js.test.js |
| AC2.4.3 | Covered |  | u1-walking-skeleton: test/u1/access.test.js |
| AC2.5.1 | Covered |  | u3-joining-and-entries: test/u3/join-rules.test.js |
| AC2.5.2 | Covered |  | u3-joining-and-entries: test/u3/join-rules.test.js |
| AC2.6.1 | Covered |  | u3-joining-and-entries: test/u3/event-page.test.js |
| AC3.1.1 | Covered |  | u3-joining-and-entries: test/u3/entry-edit.test.js |
| AC3.1.2 | Covered |  | u3-joining-and-entries: test/u3/entry-edit.test.js |
| AC3.1.3 | Covered |  | u3-joining-and-entries: test/u3/entry-edit.test.js |
| AC3.2.1 | Covered |  | u3-joining-and-entries: test/u3/withdraw.test.js |
| AC3.2.2 | Covered |  | u3-joining-and-entries: test/u3/site-js-entry.test.js |
| AC3.2.3 | Covered |  | u3-joining-and-entries: test/u3/withdraw.test.js |
| AC3.2.4 | Covered |  | u3-joining-and-entries: test/u3/withdraw.test.js |
| AC4.1.1 | Covered |  | u4-draw-rules: test/u4/draw-bar.test.js |
| AC4.1.2 | Covered |  | u4-draw-rules: test/u4/draw-bar.test.js |
| AC4.2.1 | Covered |  | u4-draw-rules: test/u4/draw-confirm.test.js |
| AC4.2.2 | Covered |  | u4-draw-rules: test/u4/site-js-draw.test.js |
| AC4.2.3 | Covered |  | u4-draw-rules: test/u4/site-js-draw.test.js |
| AC4.3.1 | Covered |  | u1-walking-skeleton: test/u1/matches.test.js |
| AC4.3.2 | Covered |  | u1-walking-skeleton: test/u1/matches.test.js |
| AC4.3.3 | Covered |  | u1-walking-skeleton: test/u1/matches.test.js |
| AC4.3.4 | Covered |  | u1-walking-skeleton: test/u1/matches.test.js |
| AC4.4.1 | Covered |  | u1-walking-skeleton: test/u1/draw.test.js; u2-event-setup: test/u2/expectations.test.js; u3-joining-and-entries: test/u3/entry-edit.test.js; u4-draw-rules: test/u4/draw-run.test.js |
| AC4.4.2 | Covered |  | u1-walking-skeleton: test/u1/draw.test.js; u4-draw-rules: test/u4/draw-run.test.js |
| AC4.5.1 | Covered |  | u4-draw-rules: test/u4/simultaneous.test.js |
| AC4.5.2 | Covered |  | u4-draw-rules: test/u4/simultaneous.test.js |
| AC5.1.1 | Covered |  | u1-walking-skeleton: test/u1/personal-link.test.js |
| AC5.1.2 | Covered |  | u1-walking-skeleton: test/u1/personal-link.test.js |
| AC5.1.3 | Covered |  | u1-walking-skeleton: test/u1/personal-link.test.js |
| AC5.1.4 | Covered |  | u1-walking-skeleton: test/u1/security.test.js |
| AC6.1.1 | Covered |  | u5-links-and-recovery: test/u5/link-lookup.test.js |
| AC6.1.2 | Covered |  | u5-links-and-recovery: test/u5/lost-link.test.js |
| AC6.1.3 | Covered |  | u5-links-and-recovery: test/u5/lost-link.test.js |
| AC6.2.1 | Covered |  | u5-links-and-recovery: test/u5/host-page.test.js |
| AC6.2.2 | Covered |  | u5-links-and-recovery: test/u5/guest-route.test.js |
| AC6.3.1 | Covered |  | u2-event-setup: test/u2/delete-event.test.js |
| AC6.3.2 | Covered |  | u2-event-setup: test/u2/site-js-organizer.test.js |
| AC6.3.3 | Covered |  | u2-event-setup: test/u2/delete-event.test.js |
| AC6.4.1 | Covered |  | u1-walking-skeleton: test/u1/not-found.test.js |

## Uncovered

None.
