# Wireframes: Secret Santa Web App (rough, low fidelity)

Inputs: the intent statement (`ideation/intent-capture/intent-statement.md`), scope document (`ideation/scope-definition/scope-document.md`), intent backlog (`ideation/scope-definition/intent-backlog.md`) and the answers in `rough-mockups-questions.md` (Q1-Q9). Proto-unit IDs PU1-PU5 come from the intent backlog.

Design direction: computers first, also works on phones (Q5); simple and festive look with holiday colours and light decoration (Q6); WCAG 2.1 AA (Q7). Everything a person types is shown back as plain text.

## Screen Inventory

| ID | Screen | Who | Reached by | Proto-unit |
|----|--------|-----|-----------|------------|
| S1 | Create event | Organizer | The app's start page | PU1 |
| S2 | Organizer page | Organizer | Private organizer link (Q2) | PU1, PU3, lost links (Q8) |
| S3 | Event page | Guests | Event link the organizer shares | PU2 |
| S4 | You're in (personal link) | Guest | After opting in | PU2 (Q1) |
| S5 | My entry (before the draw) | Guest | Personal link | PU2 (Q8 of scope) |
| S6 | My match (after the draw) | Guest | Same personal link | PU4 |
| S7 | Link not found | Anyone | A wrong or broken link | all |

Information architecture: no menus. Each person has one link that opens the one page they need: organizer link to S2, event link to S3, personal link to S5 or S6 depending on whether the draw has started.

## S1. Create event

```
+--------------------------------------------------------------+
|  * Secret Santa *                                (festive)   |
+--------------------------------------------------------------+
|  Create your Secret Santa event                       (h1)   |
|                                                              |
|  Event name                                                  |
|  [ Family Christmas 2026                              ]      |
|                                                              |
|  Gift expectations                                           |
|  [ Spend about $25. No gag gifts.                     ]      |
|  [                                                    ]      |
|                                                              |
|  [x] I will take part in the draw myself                     |
|                                                              |
|                                   [ Create event ]           |
+--------------------------------------------------------------+
```

- Questions are added on S2 after creating, so this screen stays short.
- Error state: event name empty, the message "Give your event a name" appears under the field.
- After creating: goes to S2, which shows the organizer link and the event link for the first time.
- Accessibility: h1 "Create your Secret Santa event"; landmarks header, main; keyboard entry point is the Event name field.

## S2. Organizer page

### S2a. Before the draw (populated)

```
+--------------------------------------------------------------+
|  * Secret Santa *  Family Christmas 2026         Organizer   |
+--------------------------------------------------------------+
|  Your links                                           (h2)   |
|  Organizer link (keep private)  [ ...link... ] [Copy]        |
|  Event link (share with guests) [ ...link... ] [Copy]        |
|  ! Anyone with the organizer link can run this event.        |
|                                                              |
|  Gift expectations                                    (h2)   |
|  [ Spend about $25. No gag gifts.                ] [Save]    |
|                                                              |
|  Questions for guests                                 (h2)   |
|  1. What are your hobbies?            (Required) [Edit][x]   |
|  2. Any allergies?                    (Optional) [Edit][x]   |
|  [ + Add question ]                                          |
|                                                              |
|  Taking part in the draw: Yes  [Change]                      |
|  (If yes, join from the event link like every guest.)        |
|                                                              |
|  Opted in: 6 people                                   (h2)   |
|  Ana, Ben, Chloe, Dev, Eli, Omar                             |
|                                                              |
|  Lost a link? [ Choose a guest  v ] [Show their link]        |
|                                                              |
|                                [ Start the draw ]            |
+--------------------------------------------------------------+
```

### S2b. Start the draw: confirmation

```
+------------------------------------------+
|  Start the draw?                  (h2)   |
|  6 people will each get someone to buy   |
|  for. After this, nobody can join, edit, |
|  withdraw or redo the draw.              |
|                                          |
|        [ Cancel ]   [ Start the draw ]   |
+------------------------------------------+
```

### S2c. Lost link: re-share (Q8, Q9)

```
+------------------------------------------+
|  Chloe's personal link            (h2)   |
|  [ ...link... ]  [Copy]                  |
|  ! Send it only to Chloe. Opening it     |
|  yourself shows who Chloe is buying for. |
|                                 [Close]  |
+------------------------------------------+
```

### S2d. After the draw (locked)

```
+--------------------------------------------------------------+
|  * Secret Santa *  Family Christmas 2026         Organizer   |
+--------------------------------------------------------------+
|  The draw has started. Everything is locked.          (h2)   |
|  6 people each have someone to buy for.                      |
|  (No list of matches is shown here.)                         |
|                                                              |
|  Lost a link? [ Choose a guest  v ] [Show their link]        |
+--------------------------------------------------------------+
```

- States: empty (no one opted in yet: "No one has joined yet. Share the event link." and Start the draw is disabled); too few people (Start the draw disabled with the reason in text, see Open Questions); questions list empty ("No questions yet. Guests will only give their name and email.").
- Editing a question after guests have answered it is an open question for Requirements Analysis.
- The organizer never sees a list of matches; the only way to a match is opening one guest's link (Q9).
- Accessibility: h1 is the event name; landmarks header, main; keyboard entry point is the first Copy button; the confirmation (S2b) and link (S2c) panels are dialogs that keep focus inside, close on Escape and return focus to the button that opened them; Required/Optional is shown in words, not colour alone.

## S3. Event page

### S3a. Before the draw

```
+--------------------------------------------------------------+
|  * Secret Santa *                                            |
+--------------------------------------------------------------+
|  Family Christmas 2026                                (h1)   |
|  Gift expectations: Spend about $25. No gag gifts.           |
|  6 people have joined so far.                                |
|                                                              |
|  Join the Secret Santa                                (h2)   |
|  Your name                                                   |
|  [                                              ]            |
|  Your email                                                  |
|  [                                              ]            |
|  What are your hobbies?                                      |
|  [                                              ]            |
|  Any allergies? (optional)                                   |
|  [                                              ]            |
|                                                              |
|                                         [ Join ]             |
+--------------------------------------------------------------+
```

### S3b. After the draw

```
+--------------------------------------------------------------+
|  Family Christmas 2026                                (h1)   |
|  The draw has started, so joining is closed.                 |
|  Already joined? Open your personal link to see your match.  |
+--------------------------------------------------------------+
```

- Optional questions are marked "(optional)"; the rest are required (Q5 of scope).
- Error state: a required answer or the name is missing, the message appears under that field and a summary at the top lists what to fix; nothing typed is lost.
- No names of other guests are shown (Q3).
- Accessibility: h1 is the event name; landmarks header, main; keyboard entry point is the Your name field; every field has a visible label.

## S4. You're in

```
+--------------------------------------------------------------+
|  You're in, Chloe!                                    (h1)   |
|                                                              |
|  This is your personal link. Save it now.                    |
|  [ ...personal link... ]  [Copy link]                        |
|                                                              |
|  Use it to change your answers before the draw, and to see   |
|  who you are buying for after the draw.                      |
|  Tip: bookmark this page or paste the link somewhere safe.   |
|  If you lose it, ask the organizer to send it again.         |
|                                                              |
|                                   [ Go to my entry ]         |
+--------------------------------------------------------------+
```

- Copy link shows "Copied" next to the button and announces it to screen readers.
- Accessibility: h1 "You're in"; landmarks header, main; keyboard entry point is the Copy link button.

## S5. My entry (before the draw)

```
+--------------------------------------------------------------+
|  Family Christmas 2026 - Your entry                   (h1)   |
|  The draw hasn't started yet. You can still change things.   |
|                                                              |
|  Your name      [ Chloe                         ]            |
|  Your email     [ chloe@...                     ]            |
|  What are your hobbies?   [ Pottery, hiking     ]            |
|  Any allergies? (optional)[                     ]            |
|                                                              |
|  [ Save changes ]                 [ Withdraw from the event ]|
+--------------------------------------------------------------+
```

- Withdraw asks "Withdraw from Family Christmas 2026? Your entry will be removed." with Cancel and Withdraw; afterwards the page says the entry was removed and links to the event page to join again.
- Success state: "Saved" appears near the button and is announced.
- Accessibility: h1 names the event and "Your entry"; landmarks header, main; keyboard entry point is the Your name field.

## S6. My match (after the draw)

```
+--------------------------------------------------------------+
|  * Secret Santa *  Family Christmas 2026                     |
+--------------------------------------------------------------+
|  You are buying for: Dev                              (h1)   |
|                                                              |
|  Gift expectations: Spend about $25. No gag gifts.           |
|                                                              |
|  Dev's answers                                        (h2)   |
|  What are your hobbies?                                      |
|    Board games, coffee                                       |
|  Any allergies?                                              |
|    (No answer)                                               |
|                                                              |
|  Keep it secret!                                             |
+--------------------------------------------------------------+
```

- Partial state: an optional question left blank shows "(No answer)".
- Long answers wrap; nothing is cut off.
- Accessibility: h1 "You are buying for: <name>"; landmarks header, main; keyboard entry point is the h1 (reading starts there); answers use a description list so each answer is tied to its question.

## S7. Link not found

```
+--------------------------------------------------------------+
|  We couldn't find that link.                          (h1)   |
|  Check it was copied in full, or ask the organizer to send   |
|  your personal link again.                                   |
+--------------------------------------------------------------+
```

- Accessibility: h1 as shown; landmarks header, main; keyboard entry point is the h1.

## Assumptions & Open Questions

- Assumption: the draw needs at least 3 people (with 2, each would know who has the other); Start the draw stays disabled with the reason in text until then. To confirm in Requirements Analysis.
- Assumption: the organizer, when taking part, joins through the event page like any guest and gets their own personal link, so their match appears only there.
- Open for Requirements Analysis: what happens to existing answers when the organizer edits or deletes a question after guests have answered.
- Open for Requirements Analysis: Q9 relaxed the approved intent (the organizer can see a match by opening one guest's link to re-share it); the intent statement's secrecy metric should be updated to match.
- Open for Requirements Analysis: whether the organizer link can be re-shown if the organizer loses it (no one else can re-share it).
