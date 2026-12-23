# Business Rules: U2 Event setup

Inputs: `inception/requirements-analysis/requirements.md`, `inception/user-stories/stories.md` (US1.3-US1.7, US6.3, U2's share of US4.4), `inception/domain-design/components.md` and `decisions.md` (ADR-006), `inception/contract-design/contract-summary.md` (C1, C2), `inception/refined-mockups/mockups.md` (S2, S8, C-01, C-03, C-04, C-08), U1's `functional-design/rules.md` and `functional-design-questions.md` (Q1-Q4). Each rule is checked in its owning block (components.md). Wording comes from the refined mockups; wording marked "(new)" has no mockup source and is listed at the end.

```yaml
rules:
  # Group 1: One event and gift expectations
  - id: BR1.1
    statement: While an event exists, the start page shows S8 and offers no create form; with no event it shows the create form.
    category: policy
    applies_to: GET /, POST /events
    trigger: start page opened or create form posted
    logic: IF an Event exists THEN GET / shows S8 "An event is already set up" / "Only one event can run at a time. If you're the organizer, open your organizer link." with no form, AND POST /events is refused not-allowed event-exists showing S8 (replacing U1's interim message). OTHERWISE GET / shows S1.
    violation: not-allowed event-exists; nothing saved
    source: [FR1.3]
  - id: BR1.2
    statement: Until the draw, the organizer can change the gift expectations, trimmed, up to 2,000 characters, by autosave; the event page shows the stored text.
    category: validation
    applies_to: Event.giftExpectations
    trigger: the expectations field is left (C-01)
    logic: IF the event is drawn THEN refuse. IF the trimmed text is over 2,000 characters THEN refuse with "Not saved: gift expectations can be up to 2,000 characters." (new) and keep the stored text. OTHERWISE store it (empty allowed) and answer with the stored value; the page shows "Saved ✓".
    violation: invalid with the message; not-allowed drawn
    source: [FR2.1, NFR9]

  # Group 2: Questions
  - id: BR2.1
    statement: Until the draw, the organizer can add a question with wording of 1-200 characters after trimming, marked Required or Optional, up to 20 questions; it goes after the existing ones.
    category: validation
    applies_to: Question
    trigger: a new question row's wording is first saved (C-03)
    logic: IF drawn THEN refuse. IF 20 questions exist THEN refuse with "You've reached the limit of 20 questions." IF the trimmed wording is empty THEN store nothing (the page removes the empty row with no message). IF over 200 THEN refuse with "Not saved: questions can be up to 200 characters." OTHERWISE store it with position one more than the highest in use.
    violation: invalid; not-allowed drawn; not-allowed full (limit reached)
    source: [FR2.2, NFR9]
  - id: BR2.2
    statement: Until the draw, the organizer can change a question's wording or its Required/Optional mark; the question keeps its identity, so guests' answers stay.
    category: policy
    applies_to: Question.text, Question.required
    trigger: a question's wording field is left, or its Required/Optional choice changes
    logic: IF drawn THEN refuse. IF the trimmed wording is empty THEN refuse with "Not saved: a question needs some wording." (new) and keep the stored text. IF over 200 THEN refuse as BR2.1. OTHERWISE store the change; Answers are not touched.
    violation: invalid; not-found for an unknown question; not-allowed drawn
    source: [FR2.2]
  - id: BR2.3
    statement: Deleting a question, after the C-04 confirmation, removes the question and every guest's answer to it in one transaction.
    category: policy
    applies_to: Question, Answer
    trigger: Delete confirmed
    logic: IF drawn THEN refuse. OTHERWISE delete all Answers of the question and the question together; the other questions keep their order. The confirmation names the wording and says answers will be removed when at least one guest answered it, otherwise only that the question will be removed.
    violation: not-found for an unknown question; not-allowed drawn
    source: [FR2.2]
  - id: BR2.4
    statement: Adding a required question, or switching one to Required, after guests joined is never refused and touches no answer; for those guests the question counts as unanswered.
    category: calculation
    applies_to: addQuestion, updateQuestion, guests.unansweredRequired(guestId)
    trigger: a required question added or switched to Required while guests exist
    logic: store the change and leave every Answer as it is (Q2). A guest's unanswered required questions are the Questions with required true for which the guest's Answer is missing or empty, in question order. Ownership (C2): U2 builds guests.unansweredRequired with this definition and uses it on U1's read-only entry page (the personal link before the draw), which shows "Needs an answer" beside each such question; U2 tests both. U3 reuses the function in the editable entry (S5) and refuses a save while any remain, which completes AC1.5.4's "must be answered to save". C2's "U3" note for unansweredRequired moves to U2.
    violation: none
    source: [FR2.2, FR4.1]

  # Group 3: Who has joined
  - id: BR3.1
    statement: The organizer page lists the names of everyone who has joined, alphabetically ignoring case and accents with earlier joiners first on equal names, with the total, or the empty-state message; never emails, answers or matches.
    category: authorization
    applies_to: S2 Who has joined
    trigger: organizer page shown
    logic: IF no guests THEN show "No one has joined yet. Share the event link." OTHERWISE heading "Who has joined: N people" ("1 person" for one) and the names in order. Order uses one fixed, locale-neutral Unicode collation that ignores case and accents ("Émile" sorts with "Emile", "ana" with "Ana"), then join time; the sort happens on the server so every device sees the same order. Only names are read for this section.
    violation: none
    source: [FR2.3, NFR1]

  # Group 4: Take part and the organizer's own entry
  - id: BR4.1
    statement: Until the draw, the organizer can change whether they take part; switching to No after joining removes their entry, answers and personal link, after the C-04 confirmation.
    category: policy
    applies_to: Event.organizerTakesPart, the organizer's Guest
    trigger: a take-part radio button chosen (C-08)
    logic: IF drawn THEN refuse. IF the choice is No AND an organizer Guest exists THEN, in one transaction, store No and remove that Guest as a withdrawal (its Answers deleted and its personal secret revoked). OTHERWISE store the choice. Answer with { takingPart, joined }.
    violation: not-allowed drawn
    source: [FR2.4]
  - id: BR4.2
    statement: The organizer joins through the organizer-mode join form opened from the organizer page; the Guest created that way is marked as the organizer, and only one can be.
    category: authorization
    applies_to: /o/{organizerSecret}/join
    trigger: GET or POST of the organizer-mode join
    logic: The address needs the organizer secret (else S7a). IF drawn THEN refuse not-allowed drawn, as U1 refuses any join after the draw. IF an organizer Guest already exists THEN send the browser to the organizer page. OTHERWISE show the S3 join form; a valid post applies every join rule an ordinary join has at that time (U1's name, email, answers, one transaction and duplicate email; U3's guest limit once U3 is built, so the organizer counts toward it), stores the Guest with isOrganizer true, sets organizerTakesPart to Yes in the same transaction even if it was No, and goes to S4 for the new personal link. Only this route marks the organizer (ADR-006): a person who joins through the public event link is an ordinary guest even if it is the organizer, so the organizer page still says "You haven't joined yet"; the organizer-mode form says "Join here so your organizer page knows it's you." (new) to steer them to it.
    violation: invalid as U1; not-allowed drawn or email-taken
    source: [FR2.4]
  - id: BR4.3
    statement: The organizer page says whether the organizer has joined.
    category: policy
    applies_to: S2 take-part status line
    trigger: organizer page shown
    logic: IF Yes and joined THEN "You have joined." IF Yes and not joined THEN "You haven't joined yet." with a "Join from the event page" link to the organizer-mode join. IF No THEN nothing more. After the draw there are no radio buttons, only plain text from the joined state: "You joined and are in the draw." when an organizer Guest exists, otherwise "You're not in the draw." (both new; they replace the mockup's "You're taking part: Yes/No", which could say Yes for an organizer who never joined).
    violation: none
    source: [FR2.4]

  # Group 5: Delete the event
  - id: BR5.1
    statement: After the C-04 confirmation, deleting the event removes every guest, answer, question, match and link in one transaction, then removes the backup files; afterwards every old link is not-found and a new event can be created.
    category: policy
    applies_to: Event, Question, Guest, Answer, Match, LinkSecret, backup files
    trigger: Delete event confirmed (POST /o/{organizerSecret}/delete)
    logic: In one transaction, in this order so no record ever points at a removed one: draw.clearAll (matches), guests.clearAll (answers, then guests), access.clearAll (personal and organizer secrets and removed markers), event.deleteEvent (questions, then the event). After it commits, remove the backup copies. The backup folder is U1's start-up setting SANTA_BACKUP_DIR (U1 reliability-design.md, read through the shared settings module), and the backup command names its copies santa-YYYYMMDD-HHMMSS plus the store's file ending; only files matching that name pattern are removed, so anything else the owner keeps in the folder is left alone. A missing or empty folder means nothing to remove. IF all are removed THEN redirect to the start page (S1). IF any cannot be removed THEN write each file name (never contents) to the error log and redirect to /deleted/{token} (a one-time random token made by the delete), which shows "The event was deleted." and "These backup files couldn't be removed. Delete them by hand:" with the names (new; Q3). The names are held in memory until the app restarts or a new event is created, so reloading the page shows them again, and they also stay in the error log, so a lost page loses nothing. A wrong or old token shows S7a. The page shows only file names, never data. Allowed before and after the draw. The confirmation names the number of guests: "This removes N guests, their answers, the questions, the draw and every link. It can't be undone."
    violation: a store fault is failed and nothing is deleted
    source: [FR2.6, NFR8]

  # Group 6: Lock and page behaviour
  - id: BR6.1
    statement: After the draw, the gift expectations, questions and take-part choice are read-only on the organizer page and every change to them is refused.
    category: constraint
    applies_to: setGiftExpectations, addQuestion, updateQuestion, deleteQuestion, setTakingPart
    trigger: any of these while drawn
    logic: IF drawn THEN refuse not-allowed drawn with "The draw has started. Everything is locked." and save nothing; the page shows those sections as plain text.
    violation: not-allowed drawn
    source: [FR5.5]
  - id: BR6.2
    statement: The organizer page's controls need the page's script; with scripts off it shows a notice and the guest pages keep working.
    category: policy
    applies_to: S2
    trigger: page shown in a browser with scripts off
    logic: show "Turn on JavaScript in your browser to change these settings." (new) at the top of S2; the links, the names and Delete event's form still show.
    violation: none
    source: [FR2.1, FR2.2, FR2.4, NFR4]
  - id: BR6.3
    statement: Every background save answers in the contract's error shapes, and the page shows "Saving…", then "Saved ✓" or the message beside the field, keeping what was typed on a refusal.
    category: policy
    applies_to: expectations, questions, take-part saves
    trigger: a background save
    logic: on 200 show "Saved ✓"; on invalid show the field message and keep the stored value in the record; on not-allowed drawn reload into the locked view; on not-found show S7a; on failed show "Not saved: something went wrong. Try again." (new).
    violation: none
    source: [FR2.1, FR2.2, NFR4]
```

## Rules Summary

| ID | Rule | Category | Source |
|----|------|----------|--------|
| BR1.1 | One event: S8 instead of the create form | policy | FR1.3 |
| BR1.2 | Expectations autosave, up to 2,000 | validation | FR2.1 |
| BR2.1 | Add a question, 1-200, up to 20 | validation | FR2.2 |
| BR2.2 | Edit wording or Required; answers kept | policy | FR2.2 |
| BR2.3 | Delete a question and its answers together | policy | FR2.2 |
| BR2.4 | Unanswered required questions per guest | calculation | FR2.2, FR4.1 |
| BR3.1 | Joined names A-Z, total, empty state; names only | authorization | FR2.3, NFR1 |
| BR4.1 | Take part; No after joining removes the entry | policy | FR2.4 |
| BR4.2 | Organizer-mode join marks the organizer | authorization | FR2.4 |
| BR4.3 | "You have joined" status | policy | FR2.4 |
| BR5.1 | Delete everything, then backups; name leftovers | policy | FR2.6, NFR8 |
| BR6.1 | Locked after the draw | constraint | FR5.5 |
| BR6.2 | Scripts-off notice | policy | NFR4 |
| BR6.3 | Save feedback and error shapes | policy | FR2.1, FR2.2 |

New wording with no mockup source (to confirm with the owner): "Not saved: gift expectations can be up to 2,000 characters."; "Not saved: a question needs some wording."; "Not saved: something went wrong. Try again."; "Turn on JavaScript in your browser to change these settings."; "Join here so your organizer page knows it's you."; "You joined and are in the draw." / "You're not in the draw."; the leftover-backups page "The event was deleted." / "These backup files couldn't be removed. Delete them by hand:".
