# Security Requirements: U3 Joining and entries

Inputs: `inception/requirements-analysis/requirements.md` (NFR1-NFR3, NFR8, NFR9, NFR11), `inception/contract-design/contract-summary.md` (cross-cutting rules, C1, C2), `construction/u3-joining-and-entries/functional-design/` (functional-spec.md, rules.md BR1.1-BR4.1), and the security baseline already built by U1 and U2 (the escaping helper, the page security headers, the 64 KB request limit, the cross-site check on organizer saves, `secure_delete` on the store). No new questions: every target below comes from the inception NFRs and U3's design.

## Model

U3's changes sit under `/p/{personalSecret}/…` (the guest's own entry) and `/e/{eventId}/join` (public joining). Possession of a personal link is the only authority over that entry (NFR2). The threats U3 adds: a guest reading or changing another guest's entry, the event page leaking who has joined, typed values running as code in another person's browser, a cross-site page making a guest's browser change or withdraw their entry, a removed link reopening an entry, and a withdrawn guest's details staying visible anywhere in the app.

## Requirements

| ID | Requirement | How it is checked |
|----|-------------|-------------------|
| NFR1.1 | S3 shows only the count of people who joined: no guest name, email or answer, before the draw, when full, or after it (BR1.1) | Test: with guests joined, S3's HTML in each state holds none of their names, emails or answers |
| NFR1.2 | S5, its field-save answers and the "Save changes" answer carry only the requesting guest's own data; S7b and the withdraw confirmation page carry no guest data at all | Test: response bodies with two guests seeded |
| NFR1.3 | A withdrawn guest's name, email and answers are reachable through no page or address afterwards: not S2, S3, S5, S6, S7b nor any JSON answer | Test: after withdrawing, every page and the organizer page hold none of them |
| NFR2.1 | Every U3 address under `/p/` resolves the personal secret first: an unknown secret, an organizer secret or no secret gets the identical S7a / `not-found` answer and changes nothing; a removed marker opens only S7b (BR3.3) and never an entry | Test: each address with a wrong secret, the organizer's secret and a removed marker |
| NFR2.2 | Every U3 response under `/p/` sends `Referrer-Policy: no-referrer` and `Cache-Control: no-store` | Test: headers |
| NFR2.3 | Cross-site changes, the same rule U2 applies under `/o/`: every U3 change under `/p/` (field save, "Save changes", withdraw) is refused with `not-found` when `Sec-Fetch-Site` is present and is not `same-origin` or `none`; requests without `Sec-Fetch-Site` are accepted; `Origin` is not checked, because the `no-referrer` policy makes browsers send `Origin: null` on the app's own requests. The check reused is the Sec-Fetch-Site-only one (`isCrossSiteFetch`), not the one that also reads `Origin` (`isCrossSite`). The public join keeps the rule U1 built for it | Request tests: the app's own save (`Sec-Fetch-Site: same-origin`, `Origin: null`) is stored; the same save and a withdraw with `Sec-Fetch-Site: cross-site` change nothing |
| NFR2.4 | Field saves accept only `Content-Type: application/json`; anything else is `invalid` | Test |
| NFR2.5 | Every new or changed U3 page (S3 states, S5, the withdraw confirmation page, S7b) and every JSON answer meets the baseline U1 built: its `Content-Security-Policy` and `X-Content-Type-Options: nosniff`, no inline script or style, and the 64 KB request limit | Test: headers on each page and JSON answer; a 65 KB save is refused `invalid` |
| NFR3.1 | Names, emails, answers, question wording and the event name are inserted into S3, S5, the withdraw confirmation page, the C-04 text and S7b as plain text through the one escaping helper; the page script sets text with `textContent` and values with `.value`, never as HTML | Test: `<b>x</b><script>alert(1)</script>` as a name and an answer shows as those characters on S5 and in the C-04 text, and on S2 and S6 where they appear |
| NFR3.2 | The field part of a save address (`name`, `email`, `answer-{questionId}`) is matched against a fixed list and the current questions; it is used only as a lookup value, never inside a selector, query text or script | Test: an unknown field and `answer-` followed by markup answer `not-found`; code review |
| NFR8.1 | Withdrawing deletes the Guest and Answer rows in one transaction with the store's `secure_delete` on (as built), so their content is overwritten in the database file; the removed marker keeps only the secret and the guest's id, no name, email or answer | Test: after withdrawing, the `link_secret` row holds no personal data; after the test runs the store's compaction and write-ahead-log checkpoint (the `compact()` U2 built), a raw byte search of the database file and its `-wal` file finds none of the guest's details |
| NFR9.1 | Server-side limits, counted in Unicode code points after trimming, as U1 counts: name 1-60, email up to 254, answers up to 1,000; at most 20 people (BR1.3, BR2.2) | Tests at and one over each limit, including a limit-length value of emoji |
| NFR11.1 | Refusals (full, email taken, invalid, drawn, not-found) are not written to the error log; an unexpected fault writes one line with its code and the address with the secret replaced by `***`, and never a name, email, answer or secret | Test: error-log contents after each refusal and after a forced fault |

## Out of scope for U3

The organizer page and organizer-only saves (U2), the draw (U4), re-sending links and the host-only page (U5).
