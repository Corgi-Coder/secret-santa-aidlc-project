# Business Rules: U3 Joining and entries

Inputs: `inception/requirements-analysis/requirements.md` (FR3.1, FR3.3, FR3.5, FR3.6, FR4.1, FR4.2, FR5.5, NFR9, NFR10), `inception/user-stories/stories.md` (US2.1, US2.3, US2.5, US2.6, US3.1, US3.2, U3's share of US4.4), `inception/domain-design/components.md` and `decisions.md` (ADR-005, ADR-006), `inception/contract-design/contract-summary.md` (C1, C2), `inception/refined-mockups/mockups.md` (S3, S5, S7b, C-04), the join, lock and "Needs an answer" behaviour U1 and U2 built, and `functional-design-questions.md` (Q1-Q3). Each rule is checked in its owning block (components.md). Wording comes from the refined mockups; wording marked "(new)" has no mockup source and is listed at the end.

```yaml
rules:
  # Group 1: The event page and joining
  - id: BR1.1
    statement: Before the draw, the event page shows the event name, the gift expectations, how many people have joined, with no names, and the join form while fewer than 20 have joined.
    category: policy
    applies_to: GET /e/{eventId}
    trigger: event page opened
    logic: IF the event is drawn THEN show the closed page as built by U1 (BR1.4). OTHERWISE show the name, the expectations and the count line, where 0 reads "No one has joined yet." (new), 1 reads "1 person has joined so far." (new) and n reads "n people have joined so far." (Q3); then the join form when fewer than 20 have joined, or "This event is full (20 people)." with no form when 20 have joined (BR1.3). No guest name, email or answer appears.
    violation: none (display rule)
    source: [FR3.1, AC2.1.1, Q3]
  - id: BR1.2
    statement: A join with an email already in the event, compared without case or surrounding spaces, is refused with the duplicate message, and everything typed is kept.
    category: validation
    applies_to: guests.join
    trigger: join form posted (public or organizer mode)
    logic: IF another Guest has the same trimmed, lower-cased email THEN refuse not-allowed email-taken and re-show the form with "This email has already joined. Use your personal link, or ask the organizer to send it again." and every typed value. U1 already refuses this; U3 keeps it and adds the tests for the case and spacing variants (AC2.3.1) and kept values (AC2.3.2).
    violation: not-allowed email-taken (409); nothing saved
    source: [FR3.3, AC2.3.1, AC2.3.2]
  - id: BR1.3
    statement: At most 20 people can join, the organizer included; the 21st join is refused with the full message and nothing is saved.
    category: constraint
    applies_to: guests.join
    trigger: join form posted (public or organizer mode)
    logic: Checks run in this order inside the join's transaction - drawn (BR1.4), then IF 20 Guests already exist THEN refuse not-allowed full with "This event is full (20 people)." and show the event page without a form (the organizer-mode join shows the same message as a page message at the top of its page, not under a field); then the field rules; then the duplicate email (BR1.2). A join with 19 already joined is added.
    violation: not-allowed full (409); nothing saved
    source: [FR3.5, AC2.5.1, AC2.5.2]
  - id: BR1.4
    statement: After the draw, the event page says joining is closed and shows no form, and every join is refused.
    category: policy
    applies_to: GET /e/{eventId}, guests.join
    trigger: event page opened or join posted once drawn
    logic: IF the event is drawn THEN the event page shows "The draw has started, so joining is closed. Already joined? Open your personal link to see your match." and no form, and a posted join is refused not-allowed drawn before any other check, showing the same page. U1 built this; U3 confirms it covers the organizer-mode join and adds the tests.
    violation: not-allowed drawn (409); nothing saved
    source: [FR3.6, FR5.5, AC2.6.1, AC4.4.1]

  # Group 2: My entry (S5)
  - id: BR2.1
    statement: Until the draw, a guest's personal link opens S5, where each field saves on its own as it is left.
    category: policy
    applies_to: GET /p/{personalSecret}, PATCH /p/{personalSecret}/fields/{field}
    trigger: S5 opened; a field left after a change (scripts on)
    logic: IF the secret is a guest secret and the event is open THEN show S5 with "Your entry - <event name>" (as the mockup), "Changes save as you go. The draw hasn't started yet.", the name, email and one field per question in question order, "(optional)" on optional ones, "Needs an answer" on required ones with no answer (built by U2), and the withdraw section. Leaving a changed field sends only that field; the reply carries the stored value and the field shows "Saved ✓".
    violation: see BR2.2-BR2.5
    source: [FR4.1, AC3.1.1]
  - id: BR2.2
    statement: Each field on S5 follows the join rules for that field; a value that breaks one is not saved, the stored value stays, and the field shows "Not saved:" followed by the S3 message.
    category: validation
    applies_to: guests.updateField
    trigger: one field saved
    logic: name - trimmed, 1-60. email - trimmed, shaped like name@example.com, up to 254. answer to a required question - trimmed, 1-1,000. answer to an optional question - trimmed, 0-1,000. IF the value breaks its rule THEN refuse invalid with "Not saved: " plus the S3 message for that rule (for example "Not saved: Enter an email like name@example.com.") and change nothing. OTHERWISE store the trimmed value; an answer to a question the guest has no answer for yet is created. A field name that is not name, email or answer-{questionId} of a current question answers 404 not-found; a value that is not a string answers 400 invalid with "Not saved: " plus the message for an empty field; an answer over 1,000 characters is refused invalid with "Not saved: Answers can be up to 1,000 characters.".
    violation: invalid (400); stored value unchanged
    source: [FR4.1, NFR9, AC3.1.1]
  - id: BR2.3
    statement: Changing the email to one another guest already uses is refused; keeping one's own email, in any case or spacing, is allowed.
    category: validation
    applies_to: guests.updateField (email)
    trigger: email field saved
    logic: IF a Guest other than this one has the same trimmed, lower-cased email THEN refuse not-allowed email-taken with "Not saved: This email has already joined." and change nothing. OTHERWISE store the email as typed (trimmed) and its new comparison key together.
    violation: not-allowed email-taken (409)
    source: [FR3.3, FR4.1, AC3.1.2]
  - id: BR2.4
    statement: With scripts off, S5 offers a "Save changes" button; each field that passes is saved and each that breaks a rule shows its "Not saved:" message with what was typed, while its stored value stays.
    category: policy
    applies_to: POST /p/{personalSecret}
    trigger: S5 form posted
    logic: Only the known fields are read (name, email, answer-{questionId} of current questions). Each is checked and saved as in BR2.2 and BR2.3, all in one transaction. IF every field passed THEN show S5 with the stored values and "Your changes are saved." (new). OTHERWISE answer 400 (409 only when every refusal is email-taken, as W4 says) with S5 showing the typed text and the message under each refused field, an error summary at the top, and the other fields saved (Q2). With scripts on, the button is hidden and autosave is used.
    violation: invalid or not-allowed per field; passing fields still saved
    source: [FR4.1, Q2]
  - id: BR2.5
    statement: Once the event is drawn, the personal link shows the guest's match and every change to the entry is refused.
    category: policy
    applies_to: GET /p/{personalSecret}, guests.updateField, POST /p/{personalSecret}
    trigger: entry opened or saved once drawn
    logic: IF the event is drawn THEN GET shows S6 (built by U1); a field save is refused not-allowed drawn with "Not saved: The draw has started. Everything is locked." and the page then reloads into S6; a posted S5 form answers 409 with S6. Nothing is saved.
    violation: not-allowed drawn (409)
    source: [FR5.5, AC3.1.3, AC4.4.1]

  # Group 3: Withdraw and S7b
  - id: BR3.1
    statement: Until the draw, a guest can withdraw after confirming; their entry and answers are removed, their personal link becomes a removed marker, and the count goes down by one.
    category: policy
    applies_to: POST /p/{personalSecret}/withdraw, guests.removeGuest
    trigger: Withdraw confirmed
    logic: With scripts on, "Withdraw from event" opens C-04 "Withdraw from <event name>? Your entry and answers will be removed." with Cancel and Withdraw; Cancel changes nothing (AC3.2.2). With scripts off, the button opens a confirmation page at GET /p/{personalSecret}/withdraw with the same text, a Withdraw button and a Cancel link back to S5. Confirming posts to /p/{personalSecret}/withdraw, which in one transaction removes the Guest and all their Answers and turns the secret into a removed marker, then redirects to /p/{personalSecret}, which shows S7b.
    violation: not-allowed drawn (409, BR3.4)
    source: [FR4.2, AC3.2.1, AC3.2.2]
  - id: BR3.2
    statement: When the organizer withdraws from their own entry, "Are you taking part?" switches to No in the same transaction.
    category: policy
    applies_to: POST /p/{personalSecret}/withdraw
    trigger: the withdrawing Guest is the organizer's own Guest
    logic: IF the Guest is the organizer's THEN also set organizerTakesPart to false, so the organizer page shows No and the join prompt disappears. Everything else is as BR3.1 (Q1).
    violation: as BR3.1
    source: [FR4.2, ADR-006, Q1]
  - id: BR3.3
    statement: A removed personal link shows S7b "This entry was removed." with a link to the event page; joining again gives a new personal link.
    category: policy
    applies_to: GET /p/{personalSecret}, GET /p/{personalSecret}/welcome, POST /p/{personalSecret}, POST /p/{personalSecret}/withdraw, PATCH /p/{personalSecret}/fields/{field}
    trigger: any request with a removed marker
    logic: GET of the entry or the welcome page shows S7b "This entry was removed." / "You withdrew from this event." / "Go to the event page" (linking to /e/{eventId}) with status 200. A posted form or a second withdraw (for example a double press) redirects to /p/{personalSecret}, showing S7b. A field save answers 404 not-found and the page reloads into S7b. A new join with the same email is allowed and gets a new secret; the old link keeps showing S7b. Once the event is deleted, removed markers go and the old link shows S7a (built by U2).
    violation: none (display rule)
    source: [FR4.2, AC3.2.3, AC3.2.4]
  - id: BR3.4
    statement: Withdrawing is refused once the event is drawn.
    category: policy
    applies_to: POST /p/{personalSecret}/withdraw, GET /p/{personalSecret}/withdraw
    trigger: withdraw opened or posted once drawn
    logic: IF the event is drawn THEN the confirmation page is not shown (the entry link shows S6), and a posted withdraw answers 409 with S6; nothing is removed.
    violation: not-allowed drawn (409)
    source: [FR5.5, AC4.4.1]

  # Group 4: Simultaneous actions
  - id: BR4.1
    statement: Joins, saves and withdrawals that arrive at the same time act as if one ran after the other.
    category: constraint
    applies_to: guests.join, guests.updateField, guests.removeGuest
    trigger: two requests that change data at once
    logic: Each request runs its checks and its change inside one transaction that takes the write lock before reading (as built). So with 19 joined, two joins at once give one added and one full; two joins with the same email give one added and one email-taken; two guests saving the same new email give one saved and one email-taken; a save after a withdrawal of the same entry answers not-found; a join or save that arrives after the draw is refused drawn.
    violation: as the rule each request breaks
    source: [NFR10]
```

## Rules Summary

| Rule | Plain summary |
|------|---------------|
| BR1.1 | Event page shows the count, never names; form only while under 20 |
| BR1.2 | Duplicate email refused, typed values kept |
| BR1.3 | 20 people at most, organizer included |
| BR1.4 | Joining closed after the draw |
| BR2.1 | S5 autosaves each field |
| BR2.2 | Field rules as on S3; "Not saved:" keeps the stored value |
| BR2.3 | Email taken by another guest refused; own email allowed |
| BR2.4 | Without scripts, "Save changes" saves each passing field |
| BR2.5 | After the draw, the link shows the match and edits are refused |
| BR3.1 | Withdraw with confirmation removes entry, answers and link |
| BR3.2 | Organizer withdrawing switches take-part to No |
| BR3.3 | Removed link shows S7b; joining again gives a new link |
| BR3.4 | No withdrawing after the draw |
| BR4.1 | Simultaneous requests act one after another |

## New wording (no mockup source)

| Where | Text |
|-------|------|
| S3 count, nobody joined | "No one has joined yet." |
| S3 count, one person | "1 person has joined so far." |
| S5 after "Save changes" with every field saved (scripts off) | "Your changes are saved." |
| S5 "Save changes" button (scripts off only) | "Save changes" |
| Withdraw confirmation page title (scripts off) | "Withdraw from <event name>?" (the C-04 text, shown as a page) |
