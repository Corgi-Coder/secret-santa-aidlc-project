# Refined Mockups: Secret Santa Web App

Inputs: rough wireframes and flows (`ideation/rough-mockups/wireframes.md`, `ideation/rough-mockups/user-flow.md`), stories (`inception/user-stories/stories.md`), requirements (`inception/requirements-analysis/requirements.md`), team practices (`inception/practices-discovery/team-practices.md`) and the answers in `refined-mockups-questions.md` (Q1-Q5). Components (C-xx) are specified in `interaction-spec.md`; colours and spacing in `design-system-mapping.md`; checks in `accessibility-checklist.md`.

Mid-fidelity: real labels and layout, festive red and green (Q1) with light decoration (Q2). Every typed value is shown as plain text (NFR3).

## Shared Page Frame

```
+==============================================================================+
| [star icon] Secret Santa                              Family Christmas 2026  |  header, red band
+==============================================================================+
|                                                                              |
|   <h1 page title>                                                            |  main, max width 720 px,
|   ...                                                                        |  centred on computers
|                                                                              |
+------------------------------------------------------------------------------+
```

- A "Skip to main content" link is the first focusable item.
- Computers (≥ 768 px): content column 720 px wide, centred. Phones (320-767 px): full width with 16 px side padding, every row stacks, buttons go full width.

## Screen Index

| Screen | Stories | Notes |
|--------|---------|-------|
| S1 Create event | US1.1 | Button-submitted form |
| S2 Organizer page | US1.2, US1.4-US1.7, US4.1-US4.4, US6.1-US6.3 | One page with sections (Q3), autosave (Q4, Q5) |
| S3 Event page | US2.1, US2.2, US2.3, US2.5, US2.6 | Join button |
| S4 You're in | US2.4 | Personal link shown once |
| S5 My entry | US3.1, US3.2, US1.5 (AC1.5.4) | Autosave per field (Q5) |
| S6 My match | US5.1 | After the draw |
| S7 Not found / removed | US6.4, US3.2 (AC3.2.3), US6.2 (AC6.2.2) | Two variants |
| S8 Event already set up | US1.3 | Start page when an event exists |

## S1 Create event (US1.1)

```
  Create your Secret Santa event                                  (h1)

  Event name
  [ Family Christmas 2026                                   ]
  Up to 60 characters

  Gift expectations (optional)
  [ Spend about $25. No gag gifts.                          ]
  [                                                         ]
  Up to 2,000 characters

  Will you take part in the draw yourself?
  (o) Yes, I'll join like a guest     ( ) No, I'm only organizing

                                            [ Create event ]  red, primary
```

- Errors (AC1.1.2, AC1.1.3): message under the field with a warning icon and the word "Error:", plus an error summary at the top that links to each field; typed text kept. Exact text: "Error: Enter an event name.", "Error: Event names can be up to 60 characters.", "Error: Gift expectations can be up to 2,000 characters."
- Can't reach the app: "Error: Couldn't reach the app. Check your connection and press Create event again."; typed text kept. The button reads "Creating…" and is disabled while waiting.
- On success: S2 opens with the links section first and focus on its heading.

## S8 Event already set up (US1.3)

```
  An event is already set up                                       (h1)
  Only one event can run at a time. If you're the organizer,
  open your organizer link.
```

## S2 Organizer page (Q3: one page, sections)

Section order, most-used first; Start the draw sits in a bar fixed to the bottom of the window so it is always visible (Q3).

```
  Family Christmas 2026 — Organizer                               (h1)

  ┌ Your links ─────────────────────────────────────────── (h2) ┐
  │ Organizer link — keep this private                           │
  │ [ https://…/o/…                  ] [Copy]  Copied ✓          │
  │ Event link — share with guests                               │
  │ [ https://…/e/…                  ] [Copy]                    │
  └──────────────────────────────────────────────────────────────┘

  ┌ Who has joined: 6 people ──────────────────────────── (h2) ┐
  │ Ana · Ben · Chloe · Dev · Eli · Omar                        │
  │ Will you take part in the draw yourself?                    │
  │ (o) Yes, I'll join like a guest   ( ) No, I'm only organizing│
  │ You have joined.                                  Saved ✓   │
  └──────────────────────────────────────────────────────────────┘

  ┌ Gift expectations ────────────────────────────────── (h2) ┐
  │ [ Spend about $25. No gag gifts.                 ]  Saved ✓ │
  └──────────────────────────────────────────────────────────────┘

  ┌ Questions for guests ─────────────────────────────── (h2) ┐
  │ 1 [ What are your hobbies?        ] Required ▾  [Delete]   │
  │ 2 [ Any allergies?                ] Optional ▾  [Delete]   │
  │ [ + Add a question ]                         2 of 20       │
  └──────────────────────────────────────────────────────────────┘

  ┌ Lost a link? ─────────────────────────────────────── (h2) ┐
  │ Guest [ Chloe (chloe@example.com)  ▾ ]  [Show their link]  │
  └──────────────────────────────────────────────────────────────┘

  ┌ After the party ──────────────────────────────────── (h2) ┐
  │ Delete this event and everyone's details.  [Delete event]  │
  └──────────────────────────────────────────────────────────────┘

╔══ fixed bottom bar ═════════════════════════════════════════════╗
║ 6 people are in.                          [ Start the draw ]    ║
╚═════════════════════════════════════════════════════════════════╝
```

States:
- **No one joined** (AC1.6.2): "No one has joined yet. Share the event link." Bar: "At least 3 people must join first" with Start the draw disabled (AC4.1.1).
- **One person**: heading reads "Who has joined: 1 person".
- **Take-part choice** (US1.7, C-08): two radio buttons that save as soon as one is chosen. The line under them reads:
  - Yes, joined (AC1.7.2): "You have joined."
  - Yes, not joined (AC1.7.1): "You haven't joined yet. [Join from the event page]".
  - No, never joined: nothing more.
  - No, after joining: choosing No opens C-04 "Stop taking part? Your entry and answers will be removed, as if you withdrew." Cancel puts the choice back to Yes.
  - After the draw (AC1.7.3): plain text "You're taking part: Yes" (or No), no radio buttons.
- **Autosave** (Q4, Q5): expectations and each question's wording save when focus leaves the field; "Saving…" then "Saved ✓" beside it; an over-long value shows "Not saved: questions can be up to 200 characters." and keeps the stored text. The Required/Optional choice saves as soon as it changes.
- **Adding a question**: "+ Add a question" adds an empty row and moves focus to it; nothing is stored until wording is typed and the field is left. A row left empty is removed when focus leaves it, with no message. Guests never see an unsaved row.
- **Deleting a question** (AC1.5.3): Delete opens C-04 "Delete this question? '<wording>' and every guest's answer to it will be removed. This can't be undone." When no guest has answered it, the body reads "'<wording>' will be removed." Cancel changes nothing.
- **20 questions** (AC1.5.5): Add a question is replaced by "You've reached the limit of 20 questions."
- **After the draw** (AC4.4.2): the Gift expectations, Questions and take-part controls become read-only text; the bar reads "The draw has started. Everything is locked." with no button; no matches are listed anywhere. Lost a link? and After the party stay available.
- **Opened from the hosting computer without a link** (US6.2): a notice at the top: "Opened on the hosting computer. [Show organizer link]".

### S2 dialogs (C-04 Confirm dialog)

```
  ┌ Start the draw? ──────────────────────────── (h2) ┐
  │ 6 people will each get someone to buy for.        │
  │ After this, nobody can join, edit or withdraw,    │
  │ the expectations and questions are locked, and    │
  │ the draw can't be redone.                         │
  │                   [ Cancel ]  [ Start the draw ]  │
  └────────────────────────────────────────────────────┘

  ┌ Chloe's personal link ────────────────────── (h2) ┐
  │ [ https://…/p/…              ] [Copy]             │
  │ Send this only to Chloe. If you open it yourself, │
  │ you'll see who Chloe is buying for.               │
  │                                        [ Close ]  │
  └────────────────────────────────────────────────────┘

  ┌ Delete this event? ───────────────────────── (h2) ┐
  │ This removes 6 guests, their answers, the         │
  │ questions, the draw and every link. It can't be   │
  │ undone.                                           │
  │                   [ Cancel ]  [ Delete event ]    │
  └────────────────────────────────────────────────────┘
```

## S3 Event page (US2.1, US2.2)

```
  Family Christmas 2026                                           (h1)
  Gift expectations: Spend about $25. No gag gifts.
  6 people have joined so far.

  Join the Secret Santa                                           (h2)
  Your name                [                                ]
                           Up to 60 characters
  Your email               [                                ]
                           For example name@example.com
  What are your hobbies?   [                                ]
                           Up to 1,000 characters
  Any allergies? (optional)[                                ]
                           Up to 1,000 characters

                                                  [ Join ]
```

- Field messages (exact text, NFR9):
  - Empty name: "Error: Enter your name."
  - Name too long: "Error: Names can be up to 60 characters."
  - Invalid email: "Error: Enter an email like name@example.com."
  - Email too long: "Error: Emails can be up to 254 characters."
  - Required answer empty: "Error: Answer this question."
  - Answer too long: "Error: Answers can be up to 1,000 characters."
- Can't reach the app: the summary reads "Error: Couldn't reach the app. Check your connection and press Join again." and everything typed is kept.
- The event fills up or the draw starts while the page is open: pressing Join shows the matching full or closed message below instead of adding the guest (NFR10).

- Errors (AC2.2.2, AC2.3.1): field messages plus a summary at the top; duplicate email: "This email has already joined. Use your personal link, or ask the organizer to send it again."
- Full (AC2.5.1): form replaced by "This event is full (20 people)."
- After the draw (AC2.6.1): "The draw has started, so joining is closed. Already joined? Open your personal link to see your match."
- Join button shows "Joining…" and is disabled while the request is in progress (AC2.2.5).

## S4 You're in (US2.4)

```
  You're in, Chloe!                                               (h1)

  Your personal link — save it now
  [ https://…/p/…                          ] [Copy link]

  Use it to change your answers before the draw and to see who
  you're buying for after it. Bookmark this page or paste the link
  somewhere safe. If you lose it, the organizer can send it again —
  and could then see who you're buying for.

                                          [ Go to my entry ]
```

## S5 My entry, before the draw (US3.1, US3.2)

```
  Your entry — Family Christmas 2026                              (h1)
  Changes save as you go. The draw hasn't started yet.

  Your name                [ Chloe                      ] Saved ✓
                           Up to 60 characters
  Your email               [ chloe@example.com          ]
                           For example name@example.com
  What are your hobbies?   [ Pottery, hiking            ]
                           Up to 1,000 characters
  Your favourite colour?   [                            ] Needs an answer
                           Up to 1,000 characters
  Any allergies? (optional)[                            ]
                           Up to 1,000 characters

  ┌ Can't take part? ─────────────────────────────── (h2) ┐
  │                               [ Withdraw from event ]  │
  └─────────────────────────────────────────────────────────┘
```

- "Needs an answer" marks a required question added after Chloe joined (AC1.5.4).
- A value that breaks a rule shows "Not saved:" and the same text as S3 under the field (for example "Not saved: Enter an email like name@example.com."), and the stored value stays (Q5). A duplicate email shows "Not saved: This email has already joined." (AC3.1.2).
- Withdraw confirms in C-04: "Withdraw from Family Christmas 2026? Your entry and answers will be removed." Afterwards the page becomes S7b.

## S6 My match, after the draw (US5.1)

```
  You are buying for: Dev                                         (h1)

  Gift expectations: Spend about $25. No gag gifts.

  Dev's answers                                                   (h2)
  What are your hobbies?
      Board games, coffee
  Any allergies?
      (No answer)

  Keep it secret!
```

- Heading wording follows AC5.1.1 exactly. Long answers (up to 1,000 characters) wrap within the column; nothing is cut off (AC5.1.4).

## S7 Not found and removed (US6.4, AC3.2.3)

```
  S7a  We couldn't find that link.                                (h1)
       Check it was copied in full, or ask the organizer.

  S7b  This entry was removed.                                    (h1)
       You withdrew from this event. [Go to the event page]
```

## Loading

Pages arrive ready from the app, so there is no separate loading screen. If a page takes more than 1 second, the browser's own progress shows; no spinner is drawn. Actions in progress show their "…ing" button label (interaction-spec.md).

## Responsive Behaviour

| Width | Behaviour |
|-------|-----------|
| ≥ 1024 px | 720 px centred column; label and field side by side on S3 and S5 |
| 768-1023 px | Same column; labels above fields |
| 320-767 px | Full width, labels above fields, buttons full width, link fields wrap with Copy below, bottom bar stays fixed and its text wraps above the button |
| Window under 480 px tall, or 200% zoom | The draw bar stops being fixed and sits at the end of the page, so it never covers content or the focused item |

## Assumptions & Open Questions

- The sections' order on S2 is a design choice from Q3 ("most-used first"); it can change without affecting any story.
- The exact link format (`/o/…`, `/e/…`, `/p/…`) is illustrative; it is decided in Application Design.
