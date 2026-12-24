# Security Requirements: U4 Draw rules

Inputs: `inception/requirements-analysis/requirements.md` (NFR1, NFR2, NFR3, NFR9, NFR11), `inception/contract-design/contract-summary.md` (cross-cutting rules, C1 `/o/{organizerSecret}/draw`), `construction/u4-draw-rules/functional-design/` (functional-spec.md, rules.md BR1.1-BR4.1), and the baseline U1-U3 built (the escaping helper, the page security headers, the 64 KB request limit, `organizerRoute` with its Sec-Fetch-Site check). No new questions: every target comes from the inception NFRs and U4's design.

## Model

U4's only actions are the organizer's: viewing the draw confirmation and starting the draw, both under `/o/{organizerSecret}/…`. The threats: someone without the organizer link starting the draw, another site making the organizer's browser start it, the organizer page or confirmation revealing who has whom or who has not answered, and a double start producing two sets of matches.

## Requirements

| ID | Requirement | How it is checked |
|----|-------------|-------------------|
| NFR1.1 | After the draw, the organizer page and the confirmation page hold no recipient name, pairing or match data, for 3 and for 20 people (BR3.3) | Test: after the draw, S2's HTML holds no "buying for", no `match` test id, and for every guest the page holds no other guest's name within the same list item, paragraph or table row as "buys for", "gives to", "→" or "buying" |
| NFR1.2 | The missing-answers warning gives only a count, never names, emails or which questions (BR2.2) | Test: confirmation page and S2 dialog text with two guests missing answers |
| NFR2.1 | `GET` and `POST /o/{organizerSecret}/draw` resolve the organizer secret first; a personal, removed, unknown or missing secret gets the identical S7a and changes nothing | Test: each with a personal secret, a wrong secret and none |
| NFR2.2 | Both draw addresses run through U2's `organizerRoute` guard, so the draw post is refused with not-found when `Sec-Fetch-Site` is present and not `same-origin` or `none`; `Origin` is not read (the page sends `Origin: null` under `no-referrer`) | Test: the draw with `Sec-Fetch-Site: cross-site` writes no match; with `same-origin` plus `Origin: null` it draws |
| NFR2.3 | Both draw responses send `Referrer-Policy: no-referrer`, `Cache-Control: no-store`, the baseline `Content-Security-Policy` and `X-Content-Type-Options: nosniff`; the post is under the 64 KB limit | Test: headers |
| NFR3.1 | The event name and counts in the bar, the dialog and the confirmation page are inserted as plain text through the escaping helper; the page script sets the dialog count with `textContent` | Test: an event named `<b>x</b><script>alert(1)</script>` shows as text in the dialog and the confirmation page |
| NFR11.1 | Refused draws (too-few, already-drawn) are not logged; a fault while drawing writes one error-log line with the secret replaced by `***` and no name | Test: error log after each refusal and after a forced fault |

## Out of scope for U4

The matching's fairness and randomness (U1, FR5.3, FR5.4), the lock on other changes (U1-U3), links and recovery (U5).
