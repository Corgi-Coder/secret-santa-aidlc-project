# Performance Requirements: U4 Draw rules

Inputs: `inception/requirements-analysis/requirements.md` (NFR4, NFR5, NFR6), `inception/refined-mockups/accessibility-checklist.md` (A7, A11b), `construction/u4-draw-rules/functional-design/functional-spec.md` (W1-W4) and the existing stack.

## Targets

| ID | Requirement | Measure |
|----|-------------|---------|
| NFR6.1 | With 20 guests and 20 questions, 95% of S2 loads (including the missing-answers count) and of confirmation-page loads answer within 1 second, and the draw itself (match computation, 20 match rows and the lock) answers within 1 second, measured at the host | Request-level test: 100 S2 and confirmation loads on a seeded database; 20 separate draws on fresh seeded databases, every one under 1 second (with 20 samples the 95th percentile is the maximum); 100 page loads at the 95th percentile under 1 second |
| NFR6.2 | The missing-answers count is one query over guests, required questions and answers, not one per guest | Code review |
| NFR4.1 | The draw bar and dialog meet WCAG 2.1 AA: the bar is last in tab order (A7); the disabled reason is visible text tied to the button (`aria-describedby`); the bar text is a polite live region; the dialog keeps focus inside, Cancel and Escape return focus to Start the draw (AC4.2.3); the confirmation page has a focused heading and a Cancel link | Request tests for the attributes and order; script tests for focus; by-hand keyboard and screen-reader check |
| NFR5.1 | The bar never covers content or the focused item: fixed only when the window is at least 480 px tall, with page bottom padding at least its height; not fixed under 480 px tall or at 200% zoom; text above a full-width button under 768 px wide (A11b) | CSS review; by-hand check at 320 px wide, a 400 px tall window and 200% zoom |

By-hand checks (NFR4.1, NFR5.1) are recorded, with the date and the devices used, in U4's `code-generation/code-summary.md` under "By-hand checks".
