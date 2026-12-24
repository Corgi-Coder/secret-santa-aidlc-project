# User Stories

Source: `inception/requirements-analysis/requirements.md`. Grouped by the journey (Q1), small (Q2), personas Omar and Sally (Q3), priorities per Q4. Each story lists the requirements it covers. INVEST notes: every story can be tested on its own by seeding the state it needs (an event, joined guests, a finished draw) rather than by running earlier stories, so "Depends on" names only the data a test sets up. Throughout, text people type is shown as plain text (NFR3) and every screen meets WCAG 2.1 AA and the device rules (NFR4, NFR5).

## Group 1: Set up the event

### US1.1 Create the event (Must Have)
As Omar, I want to create an event with a name, gift expectations and whether I take part, so that guests have something to join.
Covers: FR1.1, NFR9. Depends on: no event existing.
- **AC1.1.1** Given no event exists, when Omar submits a name, gift expectations and his take-part choice, then the event is created and the organizer page opens.
- **AC1.1.2** Given Omar leaves the name empty or only spaces, when he submits, then "Give your event a name" appears under the field and everything he typed is kept.
- **AC1.1.3** Given Omar types a 61-character name or 2,001 characters of expectations, when he submits, then a message names the limit and nothing is saved.
- **AC1.1.4** Given Omar types `<b>Party</b>` as the name, when the event is created, then the page shows exactly `<b>Party</b>` as text.

### US1.2 Get my two links (Must Have)
As Omar, I want a private organizer link and a separate event link, so that I can manage the event and invite guests without giving them control.
Covers: FR1.2, NFR2. Depends on: an event.
- **AC1.2.1** Given Omar has just created the event, when the organizer page opens, then it shows the organizer link and the event link, each with a Copy button, and a note that the organizer link must be kept private.
- **AC1.2.2** Given Omar presses Copy, when the link is copied, then "Copied" appears beside the button and is announced to screen readers.
- **AC1.2.3** Given the event link, when anyone opens it, then they see the event page and never the organizer page.
- **AC1.2.4** Given two events created one after another, when their organizer links are compared, then they share no secret part.

### US1.3 One event at a time (Must Have)
As Omar, I want the app to say an event is already set up, so that I don't create a second one by mistake.
Covers: FR1.3. Depends on: an event.
- **AC1.3.1** Given an event exists, when anyone opens the start page, then it says an event is already set up and offers no create form.
- **AC1.3.2** Given no event exists, when anyone opens the start page, then the create form appears.

### US1.4 Change the gift expectations (Must Have)
As Omar, I want to change the gift expectations until the draw, so that guests see the current guidance.
Covers: FR2.1, FR5.5. Depends on: an event.
- **AC1.4.1** Given the draw has not started, when Omar saves new expectations, then "Saved" appears and the event page shows the new text.
- **AC1.4.2** Given the draw has started, when Omar opens the organizer page, then the expectations cannot be changed.

### US1.5 Write questions for guests (Must Have)
As Omar, I want to add, edit and delete questions and mark each required or optional, so that givers learn what their recipient likes.
Covers: FR2.2, NFR9. Depends on: an event.
- **AC1.5.1** Given the draw has not started, when Omar adds a question marked Required, then it appears in his list and on the join form without "(optional)".
- **AC1.5.2** Given a guest answered a question, when Omar edits its wording, then the guest's answer is kept.
- **AC1.5.3** Given a guest answered a question, when Omar deletes it, then that answer is removed.
- **AC1.5.4** Given a guest joined before Omar added a new required question, when the guest next opens their entry, then that question is shown as unanswered and must be answered to save.
- **AC1.5.5** Given 20 questions exist, when Omar tries to add another, then he is told the limit is 20.

### US1.6 See who has joined (Must Have)
As Omar, I want to see the names of everyone who has joined and the total, so that I know when to start the draw.
Covers: FR2.3, NFR1. Depends on: an event.
- **AC1.6.1** Given 4 guests have joined, when Omar opens the organizer page, then he sees their 4 names and "4 people".
- **AC1.6.2** Given no one has joined, when Omar opens the organizer page, then he sees "No one has joined yet. Share the event link."
- **AC1.6.3** Given guests have answered questions, when Omar opens the organizer page, then no answers and no matches are shown.

### US1.7 Choose whether I take part (Must Have)
As Omar, I want to change whether I take part until the draw and see whether I have joined, so that I'm in the draw only if I mean to be.
Covers: FR2.4. Depends on: an event.
- **AC1.7.1** Given Omar chose to take part but has not joined, when he opens the organizer page, then it says he has not joined yet and links to the event page.
- **AC1.7.2** Given Omar has joined through the event page, when he opens the organizer page, then it says he has joined.
- **AC1.7.3** Given the draw has started, when Omar opens the organizer page, then the take-part choice cannot be changed.

## Group 2: Join

### US2.1 See the event before joining (Must Have)
As Sally, I want to see the event name, gift expectations and how many have joined, so that I can decide whether to take part.
Covers: FR3.1, NFR5. Depends on: an event.
- **AC2.1.1** Given 6 guests have joined, when Sally opens the event link, then she sees the event name, the expectations, "6 people have joined so far" and the join form, and no guest names.
- **AC2.1.2** Given Sally opens the event link on a phone 320 pixels wide, when the page loads, then nothing needs sideways scrolling.

### US2.2 Join with my details and answers (Must Have)
As Sally, I want to join with my name, email and answers, so that my Secret Santa knows what I like.
Covers: FR3.2, NFR3, NFR4, NFR9, NFR10. Depends on: an event with questions.
- **AC2.2.1** Given the draw has not started, when Sally enters a name, a valid email and every required answer and presses Join, then she is added and the total goes up by one.
- **AC2.2.2** Given Sally leaves a required answer empty, when she presses Join, then a message under that field and a summary at the top name what to fix, and everything she typed is kept.
- **AC2.2.3** Given Sally leaves an optional question empty, when she presses Join, then she is added.
- **AC2.2.4** Given Sally types `<script>alert(1)</script>` as an answer, when her giver later reads it, then those exact characters appear and nothing runs.
- **AC2.2.5** Given Sally presses Join twice quickly, when the page responds, then she is added once.
- **AC2.2.6** Given Sally uses only the keyboard, when she fills in and sends the form, then every field and button can be reached and used.

### US2.3 Don't let me join twice (Must Have)
As Sally, I want a second join with my email to be refused, so that I don't end up in the draw twice.
Covers: FR3.3. Depends on: a guest already joined.
- **AC2.3.1** Given sally@example.com has joined, when someone joins with " Sally@Example.com ", then the join is refused with a message to use the personal link or ask the organizer.
- **AC2.3.2** Given the refusal, when it shows, then everything typed is kept.

### US2.4 Get my personal link (Must Have)
As Sally, I want my personal link right after joining, so that I can come back to my entry and later my match.
Covers: FR3.4, NFR2. Depends on: a successful join.
- **AC2.4.1** Given Sally has just joined, when the confirmation shows, then it shows her personal link with a Copy button and advice to save it.
- **AC2.4.2** Given the confirmation, when Sally reads it, then it says the organizer can re-send a lost link and could then see her match.
- **AC2.4.3** Given two guests have joined, when their personal links are compared, then neither can be worked out from the other.

### US2.5 Tell me when the event is full (Must Have)
As Sally, I want to be told when the event is full, so that I know why I can't join.
Covers: FR3.5. Depends on: 20 guests joined.
- **AC2.5.1** Given 20 guests have joined, when Sally presses Join, then she is told the event is full and is not added.
- **AC2.5.2** Given 19 guests have joined, when Sally joins, then she is added.

### US2.6 Joining closes at the draw (Must Have)
As Sally, I want the event page to say joining is closed after the draw, so that I'm not left wondering.
Covers: FR3.6, FR5.5. Depends on: a finished draw.
- **AC2.6.1** Given the draw has started, when Sally opens the event link, then it says joining is closed, shows no form, and suggests opening her personal link.

## Group 3: Manage my entry

### US3.1 Change my entry (Must Have)
As Sally, I want to change my name, email and answers until the draw, so that my giver sees correct information.
Covers: FR4.1, FR5.5. Depends on: a joined guest.
- **AC3.1.1** Given the draw has not started, when Sally opens her personal link, changes an answer and saves, then "Saved" appears and the change is kept.
- **AC3.1.2** Given Sally changes her email to one another guest already uses, when she saves, then it is refused as in US2.3.
- **AC3.1.3** Given the draw has started, when Sally opens her personal link, then she sees her match and cannot change her entry.

### US3.2 Withdraw from the event (Must Have)
As Sally, I want to withdraw before the draw, so that I'm not given someone to buy for if I can't take part.
Covers: FR4.2. Depends on: a joined guest.
- **AC3.2.1** Given the draw has not started, when Sally presses Withdraw and confirms, then her entry and answers are removed and the total goes down by one.
- **AC3.2.2** Given Sally presses Withdraw and cancels, when the dialog closes, then nothing changes.
- **AC3.2.3** Given Sally has withdrawn, when her old personal link is opened, then it shows "This entry was removed" with a link to the event page.
- **AC3.2.4** Given Sally withdrew and joins again, when the confirmation shows, then she gets a new personal link.

## Group 4: Run the draw

### US4.1 Start only with enough people (Must Have)
As Omar, I want the draw to need at least 3 people, so that no one can work out who has whom.
Covers: FR5.1. Depends on: an event with guests.
- **AC4.1.1** Given 2 guests have joined, when Omar views the organizer page, then Start the draw is disabled with "At least 3 people must join first".
- **AC4.1.2** Given 3 guests have joined, when Omar views the organizer page, then Start the draw is available.

### US4.2 Confirm before starting (Must Have)
As Omar, I want to confirm before the draw starts, so that I don't lock the event by accident.
Covers: FR5.2. Depends on: at least 3 guests.
- **AC4.2.1** Given Omar presses Start the draw, when the confirmation appears, then it says that afterwards nobody can join, edit, withdraw or redo the draw.
- **AC4.2.2** Given the confirmation, when Omar cancels, then nothing changes.
- **AC4.2.3** Given the confirmation, when Omar presses Escape, then it closes and focus returns to Start the draw.

### US4.3 A fair draw (Must Have)
As Omar, I want everyone given exactly one other person, at random, so that the exchange is fair.
Covers: FR5.3, FR5.4. Depends on: 3 to 20 guests.
- **AC4.3.1** Given 3 guests, when the draw runs, then each gives to exactly one other and receives from exactly one other, and no one has themselves.
- **AC4.3.2** Given 20 guests, when the draw runs, then the same holds.
- **AC4.3.3** Given a fixed random source, when the draw runs twice with it, then the matches are the same both times.
- **AC4.3.4** Given 4 guests and many draws with different random sources, when the results are collected, then every valid set of matches appears.

### US4.4 Everything locks after the draw (Must Have)
As Omar, I want everything locked once the draw starts, so that the matches stay valid.
Covers: FR5.5. Depends on: a finished draw.
- **AC4.4.1** Given the draw has started, when anyone tries to join, change or withdraw an entry, change expectations or questions, change the take-part choice, or start the draw again, then the change is refused and nothing is saved.
- **AC4.4.2** Given the draw has started, when Omar opens the organizer page, then it says the draw has started and shows no list of matches.

### US4.5 The draw runs only once (Must Have)
As Omar, I want the draw to run once even if pressed twice, so that no one gets two different matches.
Covers: FR5.6, NFR10. Depends on: at least 3 guests.
- **AC4.5.1** Given Start the draw is confirmed twice at the same moment from two devices, when both finish, then one set of matches exists.
- **AC4.5.2** Given a guest presses Join at the moment the draw starts, when both finish, then either the guest is in the draw or the join is refused as closed; never in the list without a match.

## Group 5: See my match

### US5.1 See whom I'm buying for (Must Have)
As Sally, I want to see my recipient's name, the gift expectations and their answers, so that I can choose a gift they'll like.
Covers: FR6.1, FR6.2, NFR1. Depends on: a finished draw.
- **AC5.1.1** Given the draw has started, when Sally opens her personal link, then she sees "You are buying for: <name>", the expectations and that person's answer to each question.
- **AC5.1.2** Given her recipient left an optional question blank, when Sally views the page, then that question shows "(No answer)".
- **AC5.1.3** Given the draw has started, when Sally views the page, then no one else's match appears anywhere on it.
- **AC5.1.4** Given a 1,000-character answer, when Sally views it, then it wraps and nothing is cut off.

## Group 6: Recover links and clean up

### US6.1 Re-share a lost personal link (Should Have)
As Omar, I want to look up a guest's personal link, so that a guest who lost theirs can get back in.
Covers: FR7.1, NFR1. Depends on: joined guests.
- **AC6.1.1** Given guests have joined, when Omar chooses a guest by name and email, then that guest's personal link is shown with a Copy button and a warning that opening it shows whom they buy for.
- **AC6.1.2** Given two guests named Alex, when Omar opens the list, then their emails tell them apart.
- **AC6.1.3** Given the draw has started, when Omar uses the lookup, then it still works and still shows no list of matches.

### US6.2 Get the organizer link back from the host computer (Should Have)
As Omar, I want to open the organizer page from the computer hosting the app, so that losing the organizer link doesn't lose the event.
Covers: FR2.5. Depends on: an event.
- **AC6.2.1** Given Omar is on the hosting computer, when he opens the organizer page without the link, then it opens and can show the organizer link.
- **AC6.2.2** Given a guest on another device, when they try to open the organizer page without the link, then they see the not-found page.

### US6.3 Delete the event (Should Have)
As Omar, I want to delete the whole event after the party, so that guests' details aren't kept.
Covers: FR2.6, NFR8. Depends on: an event.
- **AC6.3.1** Given an event with guests, when Omar presses Delete event and confirms, then every guest, answer, question, match and link is removed and the start page offers a new event.
- **AC6.3.2** Given Omar presses Delete event and cancels, then nothing changes.
- **AC6.3.3** Given the event was deleted, when any old link is opened, then the not-found page shows.

### US6.4 A clear page for a broken link (Must Have)
As Sally, I want a clear message when a link doesn't work, so that I know to check it or ask the organizer.
Covers: FR8.1. Depends on: nothing.
- **AC6.4.1** Given a mistyped or unknown link, when it is opened, then the page says the link wasn't found, suggests checking it or asking the organizer, and does not say what kind of link it was.

## Not Covered by a Single Story

NFR6 (speed), NFR7 (reachability and surviving restarts), NFR11 (error logging), NFR12 (test-first and coverage) and NFR13 ($0) apply to the whole app and are traced to NFR Requirements in `traceability.json`.
