# Functional Specification: U3 Joining and entries

Inputs: `entities.md`, `rules.md` and `functional-design-questions.md` (Q1-Q3) in this folder; `inception/units-generation/unit-of-work.md` (U3) and `unit-of-work-story-map.md`; `inception/user-stories/stories.md`; `inception/requirements-analysis/requirements.md`; `inception/domain-design/components.md` and `decisions.md` (ADR-005, ADR-006); `inception/contract-design/contract-summary.md` (C1, C2, the four error kinds); `inception/refined-mockups/mockups.md` (S3, S5, S7b, C-04); and the code U1 and U2 built, which U3 extends.

## Scope

U3 builds everything a guest does before the draw beyond the basic join that U1 built: the joined count on the event page, the full and closed states, the duplicate email at join and on the entry page, S5 My entry with autosave and a no-script "Save changes" button, withdrawing with confirmation, S7b for a removed link, and the refusals after the draw for joining, editing and withdrawing. It also covers simultaneous joins and double presses (its share of NFR10).

Not in U3: the basic join and S4 (U1), the organizer's page and organizer-mode join (U2, which U3's limit now also applies to), S6 My match (U1), the draw's own rules (U4), re-sending links and the host-only page (U5).

## Workflows

### W1 Open the event page (US2.1, US2.5, US2.6; BR1.1, BR1.3, BR1.4)

1. A guest opens `/e/{eventId}`. An unknown id shows S7a (as built).
2. If the event is drawn, the page says joining is closed and shows no form (BR1.4).
3. Otherwise the page shows the event name, the gift expectations and the count line ("No one has joined yet.", "1 person has joined so far." or "n people have joined so far."), with no names (BR1.1).
4. With fewer than 20 joined, the join form follows; with 20, "This event is full (20 people)." replaces it (BR1.3).

### W2 Join (US2.3, US2.5, US2.6; BR1.2-BR1.4, BR4.1)

1. The guest fills in the form and presses Join ("Joining…" while it is sent, as built).
2. In one transaction: drawn → refuse, closed page (BR1.4); 20 already joined → refuse, full page (BR1.3); a field breaks a rule → 400, form re-shown with messages (as built); email already joined → 409, form re-shown with the duplicate message and every typed value (BR1.2).
3. Otherwise the guest and answers are saved and the browser goes to S4 (as built). The organizer-mode join on `/o/{organizerSecret}/join` follows the same order, so the full refusal applies there too.

### W3 Edit my entry (US3.1; BR2.1-BR2.3, BR2.5)

1. The guest opens `/p/{personalSecret}`. A guest secret with the event open shows S5 (BR2.1).
2. With scripts on, leaving a changed field sends `PATCH /p/{personalSecret}/fields/{field}` with `{ "value": "…" }`, where field is `name`, `email` or `answer-{questionId}`.
3. In one transaction the field is checked (BR2.2, BR2.3) and stored. Replies: 200 `{ "value": "<stored>" }` and "Saved ✓"; 400 invalid with the field message, shown as "Not saved: …"; 409 email-taken, shown as "Not saved: This email has already joined."; 409 drawn, shown as "Not saved: The draw has started. Everything is locked." and the page reloads into S6 (BR2.5); 404 (the entry was withdrawn elsewhere, or the question was deleted) reloads the page into its current state.
4. A required answer that becomes filled loses its "Needs an answer" mark on the next page load.

### W4 Save my entry without scripts (US3.1; BR2.4)

1. With scripts off, S5 shows a "Save changes" button under the fields.
2. The form posts to `POST /p/{personalSecret}`. In one transaction each known field is checked and the passing ones saved.
3. All passed: 200, S5 with the stored values and "Your changes are saved.". Some refused: 400 (or 409 when the only refusals are email-taken), S5 with the typed text kept in the refused fields, their "Not saved:" messages and an error summary; the passing fields are saved.

### W5 Withdraw (US3.2; BR3.1, BR3.2, BR3.4)

1. On S5 the guest presses "Withdraw from event".
2. With scripts on, C-04 opens: "Withdraw from <event name>? Your entry and answers will be removed." Cancel closes it and changes nothing. With scripts off, the button opens `GET /p/{personalSecret}/withdraw`, a page with the same text, a Withdraw button and a Cancel link back to S5.
3. Withdraw posts `POST /p/{personalSecret}/withdraw`. In one transaction the Guest and their Answers are removed and the secret becomes a removed marker; if this was the organizer's own Guest, "Are you taking part?" is set to No (BR3.2).
4. The browser is redirected to `/p/{personalSecret}`, which shows S7b. The count on S3 is one lower.

### W6 A removed link (US3.2; BR3.3)

1. Opening a removed link shows S7b "This entry was removed." with "You withdrew from this event." and a "Go to the event page" link.
2. Joining again with the same email works and shows S4 with a new personal link; the old link keeps showing S7b.

### W7 After the draw (U3's share of US4.4; BR1.4, BR2.5, BR3.4)

1. Joining in either mode is refused drawn. The personal link shows S6; field saves, the S5 form and withdrawal are refused drawn with nothing changed.

## State Transitions

```mermaid
stateDiagram-v2
    [*] --> Joined: join (open, under 20, email free)
    Joined --> Joined: save a field (open)
    Joined --> Removed: withdraw confirmed (open)
    Removed --> [*]: event deleted
    Joined --> Matched: draw runs
    Matched --> [*]: event deleted
    note right of Removed: link shows S7b; same email may join again as a new Guest
    note right of Matched: link shows S6; no change allowed
```

Text fallback: a personal link is Joined after a join. While the event is open, saves keep it Joined and a confirmed withdrawal makes it Removed (S7b). The draw makes every Joined link Matched (S6), after which nothing changes. Deleting the event ends both.

## Entity-Relationship View (derived from entities.md)

```mermaid
erDiagram
    EVENT ||--o{ GUEST : "has (at most 20)"
    GUEST ||--o{ ANSWER : has
    GUEST ||--|| LINK_SECRET : "personal link"
```

Text fallback: the Event has up to 20 Guests; each Guest has Answers and one personal LinkSecret, which becomes a removed marker when the Guest withdraws.

## Rules Summary (derived from rules.md)

| Rule | Workflow |
|------|----------|
| BR1.1 Count, no names | W1 |
| BR1.2 Duplicate email at join | W2 |
| BR1.3 20 at most | W1, W2 |
| BR1.4 Closed after the draw | W1, W2, W7 |
| BR2.1 S5 autosave | W3 |
| BR2.2 Field rules on S5 | W3, W4 |
| BR2.3 Email taken on S5 | W3, W4 |
| BR2.4 "Save changes" without scripts | W4 |
| BR2.5 S6 and refusals after the draw | W3, W7 |
| BR3.1 Withdraw | W5 |
| BR3.2 Organizer withdraws | W5 |
| BR3.3 Removed link, S7b | W5, W6 |
| BR3.4 No withdrawing after the draw | W7 |
| BR4.1 Simultaneous actions | W2, W3, W5 |

## Edge Cases

| Case | Behaviour |
|------|-----------|
| 19 joined, two people press Join at once | One is added; the other sees the full page (BR4.1) |
| Same email joined twice at once (double press without scripts) | One is added; the second sees the duplicate message (BR1.2, BR4.1). With scripts on, the Join button is disabled after the first press (as built) |
| Guest changes their email to their own email in other case or with spaces | Saved; the shown email changes, the comparison key stays (BR2.3) |
| Two guests save the same new email at once | One saved, the other "Not saved: This email has already joined." (BR4.1) |
| Required answer cleared on S5 | "Not saved: Answer this question."; the old answer stays (BR2.2) |
| A question is deleted while a guest has S5 open, then they save that answer | 404; the page reloads without that question (W3) |
| A question is added after the guest joined | It shows empty (with "Needs an answer" when required); saving it creates the answer (BR2.2) |
| Withdraw pressed twice, or the withdraw page re-posted | The second press finds a removed marker and redirects to S7b; nothing else changes (BR3.3) |
| Guest withdraws in one tab and saves in another | The save answers 404 and that tab reloads into S7b (BR3.3) |
| The organizer withdraws from S5 | Removed like any guest and take-part set to No (BR3.2) |
| The organizer chose "No" on the organizer page after joining | Their old personal link now shows S7b instead of S7a, because every removed marker shows S7b (BR3.3); U2's take-part test that expected S7a (`test/u2/take-part.test.js`) changes with this requirement |
| The draw starts while S5 is open | The next save is refused drawn and the page reloads into S6 (BR2.5) |
| The event fills while S3 is open | Pressing Join shows the full page (BR1.3) |
| The event is deleted | Every old link, removed or not, shows S7a (as built by U2) |
| Typed text with markup, for example `<b>` | Stored and shown as the exact characters, never as markup (project rule) |

## Additions to C1 (web addresses)

Whether the cross-site check and the JSON content-type check that guard the organizer saves also guard these `/p/` addresses is decided in NFR Requirements and NFR Design; this design fixes only what each address does.

| Method and path | Purpose | Responses |
|-----------------|---------|-----------|
| `POST /p/{personalSecret}` | Save S5 without scripts (BR2.4) - added by U3 | 200 S5 saved; 400/409 S5 with messages; 409 S6 once drawn; 303 to `/p/{personalSecret}` for a removed marker; 404 S7a unknown |
| `GET /p/{personalSecret}/withdraw` | Withdraw confirmation page without scripts (BR3.1) - added by U3 | 200 page; S6 once drawn; S7b for a removed marker; 404 S7a unknown |
| `GET /p/{personalSecret}` with a removed marker | S7b (BR3.3), already listed in C1 | 200 S7b |
| `PATCH /p/{personalSecret}/fields/{field}` and `POST /p/{personalSecret}/withdraw` | Already listed in C1 | As C1; a removed marker gives 404 JSON on PATCH and 303 to S7b on POST |

## Stories

| Story | Acceptance criteria | Rules |
|-------|---------------------|-------|
| US2.1 | AC2.1.1, AC2.1.2 (320 px width, NFR stage and tests) | BR1.1 |
| US2.3 | AC2.3.1, AC2.3.2 | BR1.2 |
| US2.5 | AC2.5.1, AC2.5.2 | BR1.3 |
| US2.6 | AC2.6.1 | BR1.4 |
| US3.1 | AC3.1.1, AC3.1.2, AC3.1.3 | BR2.1-BR2.5 |
| US3.2 | AC3.2.1-AC3.2.4 | BR3.1-BR3.3 |
| US4.4 (U3's share) | AC4.4.1 for joining, editing and withdrawing; AC4.4.2 belongs to U4 | BR1.4, BR2.5, BR3.4 |
