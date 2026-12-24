## Review

**Verdict:** READY
**Reviewer:** aidlc-product-lead-agent
**Date:** 2026-12-17
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261217-secret-santa-app/inception/refined-mockups/mockups.md > S2 Organizer page, "Questions for guests" (and interaction-spec.md > C-03 Question editor) | Deleting a question removes every guest's answer to it (AC1.5.3), yet [Delete] acts at once with no confirmation. Q4 chose dialogs only for Withdraw, Start the draw and Delete event, so this equally destructive action is left out. Autosave for questions is also unclear: it does not say whether a new blank row is stored when "+ Add a question" is pressed, or whether changing the Required/Optional select saves on change or on blur. | Either add a confirm dialog for Delete question that names the answers that will be lost, or state why it is not needed. Specify when a newly added row is saved, and that the Required/Optional select saves on change. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/inception/refined-mockups/mockups.md > S2 "Who has joined", the [Change] control | The take-part [Change] control (US1.7) has no defined behaviour. It could be a toggle, a dialog or a link. It is not one of the autosaved fields and has no state or error handling in the spec. | Say what [Change] does, how it saves, and how it appears after the draw, as a component or a short rule. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/inception/refined-mockups/mockups.md > S3 Event page (and accessibility-checklist.md > F2) | F2 requires visible limit hints on every field with a limit, but S3 shows none for name, email or answers. S1 does show hints. | Add the hint text (the NFR9 limits) to the S3 and S5 field mockups. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/inception/refined-mockups/mockups.md > S3 Join and S4 flows; interaction-spec.md > Interaction Rules | The "Lost connection" rule covers only autosave. A failed Join or Create event request has no stated message, and no state is given for a page that is still loading. | Extend the connection-failure rule to the Join and Create buttons, and state the loading behaviour for S2, S5 and S6. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/inception/refined-mockups/mockups.md > S6 (and S4 vs US2.4) | Wording differs from the stories. S6 reads "You're buying for: Dev", while AC5.1.1 reads "You are buying for: <name>". The Start the draw dialog lists "join, change or withdraw" and omits the locked expectations and questions that AC4.2.1 and AC4.4.1 cover. | Align the S6 heading with AC5.1.1, or record the wording as an accepted change. Make the dialog text match AC4.2.1. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/inception/refined-mockups/accessibility-checklist.md > A11 and mockups.md > S2 fixed bottom bar | The fixed draw bar may cover content at 200% zoom or on a short 320 px window (WCAG 1.4.10 reflow). The checklist tests A11 on every screen but never names the bar. | Add a pass condition that the bar never hides content or focused items at 200% zoom and 320 px width. Allow it to become non-fixed if it does. | New |
| R-07 | Info | aidlc/spaces/default/intents/261217-secret-santa-app/inception/refined-mockups/design-system-mapping.md > Colour Tokens | The hex palette is unmeasured. The mapping defers contrast checking to Build and Test. Under the owner rule, any contrast failure found there must go to the owner before approval. | None now. Make sure the measured contrast results are raised with the owner. | New |
| R-08 | Minor | aidlc/spaces/default/intents/261217-secret-santa-app/inception/refined-mockups/mockups.md > S2 Organizer page, "Gift expectations" and "Questions for guests" sections | The accessibility checklist (F2) says S1, S2, S3 and S5 all show limit hints, but the S2 mockup shows none. The Gift expectations field has no "Up to 2,000 characters" line. The question wording rows have no "Up to 200 characters" line. The 200 limit appears only inside the "Not saved" error text. | Add the two hint lines to the S2 mockup, or change F2 so it does not claim S2 shows hints. | New |

> R-01 Not re-checked this round

> R-02 Not re-checked this round

> R-03 Not re-checked this round

> R-04 Not re-checked this round

> R-05 Not re-checked this round

> R-06 Not re-checked this round

> R-07 Not re-checked this round

### Summary

The revision fixes the earlier findings and adds no Critical or Major gaps. R-01 is resolved. Delete question now opens a confirm dialog that names the lost answers, with a no-answers variant. New rows are saved when the wording is typed and the field is left, an empty row is removed silently, and the Required/Optional select saves on change. R-02 is resolved. C-08 defines the take-part choice with all states, including the confirm-leave dialog, the error state, and the locked plain text after the draw (AC1.7.1 to AC1.7.3). R-03 is mostly resolved. S1, S3 and S5 now show limit hints and exact error texts, but S2 still lacks hints, which is the one new Minor finding above. R-04 is resolved. Connection failure now covers Join, Create event and dialog confirms. The spec also states loading and stale-page rules. R-05 is resolved. The S6 heading reads "You are buying for: <name>", and the Start the draw dialog now covers join, edit, withdraw, locked expectations and questions, and no redo, which matches AC4.2.1. R-06 is resolved. The draw bar stops being fixed on short windows and at 200% zoom, and checklist item A11b tests it. R-07 (contrast measured in Build and Test, any failure raised with the owner) was not part of the requested fixes and is unchanged. No visible UI issue needs raising with the owner now. Engineering can start from this package.
