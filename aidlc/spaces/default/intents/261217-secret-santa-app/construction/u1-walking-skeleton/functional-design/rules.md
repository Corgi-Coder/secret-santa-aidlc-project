# Business Rules: U1 Walking skeleton

Inputs: `inception/requirements-analysis/requirements.md`, `inception/user-stories/stories.md` (US1.1, US1.2, US2.2, US2.4, US4.3, US5.1, US6.4), `inception/domain-design/components.md`, `inception/contract-design/contract-summary.md`, `inception/refined-mockups/mockups.md` and `functional-design-questions.md` (Q1-Q4). Each rule is checked in its owning block (components.md); Pages holds none. Exact wording comes from the refined mockups (Q3).

```yaml
rules:
  # Group 1: Event
  - id: BR1.1
    statement: The event name is required and is 1-60 characters after trimming.
    category: validation
    applies_to: Event.name
    trigger: create event
    logic: IF the trimmed name is empty THEN refuse with "Error: Enter an event name." IF it is longer than 60 characters THEN refuse with "Error: Event names can be up to 60 characters."
    violation: invalid; S1 re-shown with the field message and the error summary; everything typed kept; nothing saved
    source: [FR1.1, NFR9]
  - id: BR1.2
    statement: Gift expectations are optional and at most 2,000 characters after trimming.
    category: validation
    applies_to: Event.giftExpectations
    trigger: create event
    logic: IF the trimmed text is longer than 2,000 characters THEN refuse with "Error: Gift expectations can be up to 2,000 characters."
    violation: invalid; as BR1.1
    source: [FR1.1, NFR9]
  - id: BR1.3
    statement: Creating the event stores the event with status open, a random eventId and the organizer secret in one transaction, then opens the organizer page.
    category: policy
    applies_to: Event, LinkSecret
    trigger: create event with valid input
    logic: IF an Event already exists (checked inside the transaction) THEN refuse. IF BR1.1, BR1.2 and a take-part choice (yes or no) all hold THEN store Event (status open, eventId from the secure random source) and create the organizer LinkSecret in the same transaction AND send the browser to the organizer page.
    violation: an existing Event is not-allowed, reason event-exists (U1 re-shows S1 with "An event is already set up."; U2 replaces this with S8); a missing take-part choice is invalid with "Error: Choose whether you take part."; a store fault is failed and nothing is kept
    source: [FR1.1, FR1.2, NFR7]
  - id: BR1.4
    statement: The event status moves from open to drawn once and never back.
    category: constraint
    applies_to: Event.status
    trigger: lock
    logic: IF status is open THEN set drawn. IF status is already drawn THEN refuse.
    violation: not-allowed, reason already-drawn; nothing changes
    source: [FR5.5, FR5.6]
  - id: BR1.5
    statement: Once the event is drawn, U1's changing actions (join, draw) are refused.
    category: constraint
    applies_to: join, draw
    trigger: join or draw while status is drawn
    logic: IF status is drawn THEN refuse the join with reason drawn, or the draw with reason already-drawn.
    violation: not-allowed; nothing saved
    source: [FR5.5]

  # Group 2: Access
  - id: BR2.1
    statement: Every organizer and personal secret, and the eventId, has at least 128 bits from the secure random source and is URL-safe; none is derived from another.
    category: constraint
    applies_to: LinkSecret.secret, Event.eventId
    trigger: create event, join
    logic: Each value is drawn fresh from the secure random source; IF a new value equals a stored one THEN draw again.
    violation: none expected; a source fault is failed
    source: [NFR2]
  - id: BR2.2
    statement: A secret opens only the addresses of its kind.
    category: authorization
    applies_to: /o/... and /p/... addresses
    trigger: any request with a secret in its address
    logic: IF the address starts with /o/ THEN only an organizer secret opens it. IF it starts with /p/ THEN only a guest secret opens it (U3 adds removed markers on GET). OTHERWISE treat it as unknown.
    violation: not-found; the S7a page
    source: [FR8.1, NFR2]
  - id: BR2.3
    statement: Every unknown, mistyped or wrong-kind link, and an /e/ address with any value but the current eventId, gets the same S7a page.
    category: policy
    applies_to: all addresses
    trigger: a link that resolves to nothing
    logic: IF resolution finds nothing THEN answer 404 with the S7a page, identical byte for byte in every case, "We couldn't find that link." and "Check it was copied in full, or ask the organizer.", naming no link kind.
    violation: none
    source: [FR8.1]
  - id: BR2.4
    statement: Full links are built from one public base address set when the app starts.
    category: policy
    applies_to: organizer link, event link, personal link
    trigger: showing a link
    logic: link = public base address + /o/{secret}, /e/{eventId} or /p/{secret}. The request's own address is never used to build a link, and the base address is never used by the hosting-computer check.
    violation: IF no base address is set, or it is not an absolute http or https address with a host and no path beyond "/", THEN the app refuses to start and says why (failed at start-up, not at request time). A trailing "/" is removed before use.
    source: [FR1.2, FR3.4, Q2]
  - id: BR2.5
    statement: Responses to addresses that carry a secret, and pages that show a secret, are never cached or referred onward, and secrets are never logged.
    category: policy
    applies_to: /o/..., /p/... responses; error log
    trigger: any such response or log entry
    logic: send no-referrer and no-store on every response whose address carries a secret or whose body shows one; replace any secret in a logged address with ***.
    violation: none
    source: [NFR2, NFR11]
  - id: BR2.6
    statement: Revoking a guest's personal secret turns it into a removed marker in the same transaction as the removal.
    category: policy
    applies_to: LinkSecret
    trigger: removeGuest
    logic: set kind to removed and keep subjectId; the secret no longer opens an entry.
    violation: none
    source: [FR4.2]

  # Group 3: Guests
  - id: BR3.1
    statement: A guest's name is 1-60 characters after trimming.
    category: validation
    applies_to: Guest.name
    trigger: join
    logic: IF empty THEN "Error: Enter your name." IF over 60 THEN "Error: Names can be up to 60 characters."
    violation: invalid; S3 re-shown with field messages, the error summary at the top and everything typed kept
    source: [FR3.2, NFR9]
  - id: BR3.2
    statement: A guest's email is in a valid form and at most 254 characters after trimming; its comparison key is the trimmed, lower-cased email.
    category: validation
    applies_to: Guest.email, Guest.emailKey
    trigger: join
    logic: IF empty or not of the form local-part@domain with a dot in the domain THEN "Error: Enter an email like name@example.com." IF over 254 THEN "Error: Emails can be up to 254 characters."
    violation: invalid; as BR3.1
    source: [FR3.2, FR3.3, NFR9]
  - id: BR3.3
    statement: Every required question has a non-empty answer; optional ones may be blank; every answer is at most 1,000 characters after trimming.
    category: validation
    applies_to: Answer.text
    trigger: join
    logic: FOR each question IF required AND the trimmed answer is empty THEN "Error: Answer this question." IF any answer is over 1,000 THEN "Error: Answers can be up to 1,000 characters."
    violation: invalid; as BR3.1
    source: [FR3.2, NFR9]
  - id: BR3.4
    statement: A valid join stores the guest, their answers and their personal secret in one transaction and then shows S4.
    category: policy
    applies_to: Guest, Answer, LinkSecret
    trigger: join with valid input while open
    logic: IF BR3.1-BR3.3 hold AND BR1.5 allows THEN store all three in one transaction AND send the browser to the welcome page for the new secret.
    violation: a store fault is failed and nothing is kept
    source: [FR3.2, FR3.4, NFR7, NFR10]
  - id: BR3.5
    statement: A second join with an email key already stored is refused, so a double press adds the guest once.
    category: constraint
    applies_to: Guest.emailKey
    trigger: join
    logic: IF the emailKey exists THEN refuse. In U1 the message is the mockups' "This email has already joined. Use your personal link, or ask the organizer to send it again."; U3 adds its tests for US2.3 and the S5 case.
    violation: not-allowed, reason email-taken; S3 re-shown with everything typed kept
    source: [FR3.3, NFR10]
  - id: BR3.6
    statement: Removing a guest removes their answers and revokes their personal secret in one step.
    category: policy
    applies_to: Guest, Answer, LinkSecret
    trigger: removeGuest (called by U2 and U3)
    logic: delete Answers of the guest, delete the Guest, apply BR2.6.
    violation: not-allowed drawn once the event is drawn
    source: [FR4.2, FR2.4]

  # Group 4: Draw
  - id: BR4.1
    statement: The matching function gives every participant exactly one other to buy for and exactly one giver, never themselves.
    category: calculation
    applies_to: computeMatches
    trigger: run the draw
    logic: Given participant ids (at least 2) and a random source, return one pair per participant forming a derangement.
    violation: fewer than 2 ids is invalid input to the function
    source: [FR5.3]
  - id: BR4.2
    statement: Every valid set of matches is equally possible, and the same random source gives the same matches.
    category: calculation
    applies_to: computeMatches
    trigger: run the draw
    logic: Shuffle the participants uniformly with the random source; IF anyone is paired with themselves THEN shuffle again. This gives every derangement the same chance, including pairs who buy for each other. The function reads nothing else. IF 1,000 shuffles in a row all pair someone with themselves THEN stop and report failed (with a fair random source this does not happen in practice; it stops a broken or fixed test source from looping forever).
    violation: failed after 1,000 attempts; nothing stored
    source: [FR5.4, NFR12]
  - id: BR4.3
    statement: The draw reads the participants, computes the matches, stores them and locks the event in one transaction, and runs at most once.
    category: policy
    applies_to: runDraw
    trigger: Start the draw
    logic: IF status is drawn THEN refuse (BR1.4). IF fewer than 2 guests THEN refuse with reason too-few (U4 raises this to 3). OTHERWISE apply BR4.1 to every Guest and store the matches and lock the event together.
    violation: not-allowed already-drawn or too-few; nothing changes
    source: [FR5.3, FR5.5, FR5.6, NFR10]
  - id: BR4.4
    statement: A giver sees only their own match, with the recipient's name, the gift expectations and the recipient's answer to every question in question order, with "(No answer)" for any blank or missing answer.
    category: authorization
    applies_to: matchFor, S6
    trigger: a guest secret opened after the draw
    logic: look up the Match by the secret's guestId only; never list or read other Matches for the page.
    violation: none
    source: [FR6.1, FR6.2, NFR1]

  # Group 5: Pages
  - id: BR5.1
    statement: Every typed value is shown as plain text and long text wraps inside the column.
    category: policy
    applies_to: every page
    trigger: rendering
    logic: insert values as text, never as markup, code or a selector; break long words so nothing is cut off or scrolls sideways.
    violation: none
    source: [NFR3, NFR5, NFR9]
  - id: BR5.2
    statement: A successful form sends the browser to the result page (Post/Redirect/Get), and the button shows its "…ing" label and is disabled while waiting.
    category: policy
    applies_to: S1, S3 forms; Start the draw
    trigger: form submit
    logic: after success answer with a redirect; while a submit is in progress, "Creating…", "Joining…" or "Starting…" is shown and the button cannot be pressed again.
    violation: none
    source: [NFR10]
  - id: BR5.3
    statement: Refused input shows a message under each field, an error summary at the top linking to each field, and keeps everything typed.
    category: policy
    applies_to: S1, S3
    trigger: invalid or not-allowed
    logic: re-show the same form with the messages from BR1.1-BR1.2 or BR3.1-BR3.5; focus moves to the summary.
    violation: none
    source: [FR1.1, FR3.2, NFR4]
  - id: BR5.4
    statement: The organizer page shows the organizer link and the event link, each with Copy, and a note that the organizer link must be kept private; S4 shows the personal link with Copy, advice to save it and the re-send line.
    category: policy
    applies_to: S2 Your links, S4
    trigger: page shown
    logic: links per BR2.4; Copy writes the link to the clipboard and shows "Copied" beside the button in a polite live region; if copying fails the link text is selected for manual copy.
    violation: none
    source: [FR1.2, FR3.4]
  - id: BR5.5
    statement: A personal link before the draw shows a read-only entry; after the draw it shows S6.
    category: policy
    applies_to: /p/{secret}
    trigger: guest secret opened
    logic: IF status is open THEN show "Your entry — <event name>", the guest's name, email and answers, and "The draw hasn't started yet." (Q4). IF drawn THEN show S6 by BR4.4.
    violation: none
    source: [FR4.1, FR6.1, Q4]
  - id: BR5.6
    statement: Every control is reachable and usable by keyboard with a visible focus and a visible label.
    category: policy
    applies_to: every page
    trigger: rendering
    logic: native form controls and buttons in reading order; a skip link first; labels tied to fields.
    violation: none
    source: [NFR4]
  - id: BR5.7
    statement: Unexpected faults show a plain error page and are logged without personal data or secrets.
    category: policy
    applies_to: every request
    trigger: failed
    logic: answer 500 with "Something went wrong. Try again."; log time, address (secrets as ***), error kind and stack; never names, emails, answers or secrets.
    violation: none
    source: [NFR11]
  - id: BR5.8
    statement: After the draw, the organizer page says the draw has started and shows no list of matches.
    category: authorization
    applies_to: S2
    trigger: organizer secret opened while status is drawn
    logic: show "The draw has started." in place of Start the draw; never read or list Matches for S2. U4 adds the full locked wording "The draw has started. Everything is locked." and the read-only sections.
    violation: none
    source: [FR5.5, NFR1]
```

## Rules Summary

| ID | Rule | Category | Source |
|----|------|----------|--------|
| BR1.1 | Event name 1-60, exact mockup messages | validation | FR1.1, NFR9 |
| BR1.2 | Expectations up to 2,000 | validation | FR1.1, NFR9 |
| BR1.3 | Create event, id and organizer secret in one transaction | policy | FR1.1, FR1.2 |
| BR1.4 | Status open to drawn once | constraint | FR5.5, FR5.6 |
| BR1.5 | Join and draw refused once drawn | constraint | FR5.5 |
| BR2.1 | 128-bit secrets and eventId, independent | constraint | NFR2 |
| BR2.2 | A secret opens only its own kind of address | authorization | FR8.1, NFR2 |
| BR2.3 | One identical S7a page for every unknown link | policy | FR8.1 |
| BR2.4 | Full links from one public base address | policy | FR1.2, FR3.4 |
| BR2.5 | No caching, no referrer, no secrets in logs | policy | NFR2, NFR11 |
| BR2.6 | Revoked secret becomes a removed marker | policy | FR4.2 |
| BR3.1 | Guest name 1-60 | validation | FR3.2, NFR9 |
| BR3.2 | Valid email up to 254; lower-cased key | validation | FR3.2, FR3.3 |
| BR3.3 | Required answers present; answers up to 1,000 | validation | FR3.2, NFR9 |
| BR3.4 | Join stores guest, answers and secret together | policy | FR3.2, FR3.4 |
| BR3.5 | Same email key refused, so a double press adds once | constraint | FR3.3, NFR10 |
| BR3.6 | Removing a guest removes answers and revokes the secret | policy | FR4.2 |
| BR4.1 | Derangement: one giver and one recipient each, never self | calculation | FR5.3 |
| BR4.2 | Uniform over all derangements; same random, same result | calculation | FR5.4 |
| BR4.3 | Draw stores matches and locks in one transaction, once | policy | FR5.6, NFR10 |
| BR4.4 | Only the giver's own match, "(No answer)" for blanks | authorization | FR6.1, NFR1 |
| BR5.1 | Plain text, long text wraps | policy | NFR3 |
| BR5.2 | Post/Redirect/Get and disabled "…ing" button | policy | NFR10 |
| BR5.3 | Field messages, summary, typed text kept | policy | FR3.2, NFR4 |
| BR5.4 | Links with Copy and their notes | policy | FR1.2, FR3.4 |
| BR5.5 | Read-only entry before the draw, S6 after | policy | FR4.1, FR6.1 |
| BR5.6 | Keyboard, focus, labels | policy | NFR4 |
| BR5.7 | Plain error page; logs without personal data | policy | NFR11 |
| BR5.8 | Organizer page after the draw: "The draw has started.", no matches | authorization | FR5.5, NFR1 |
