# Reliability Design: U3 Joining and entries

Inputs: `construction/u3-joining-and-entries/nfr-requirements/reliability-requirements.md` (NFR7.1-NFR13.1), `scalability-requirements.md` (NFR10.1-NFR10.4), `functional-design/rules.md` (BR2.4, BR3.1, BR3.2, BR4.1) and the store as built (`src/store.js`: write-ahead log, `synchronous = FULL`, `inTransaction` with `BEGIN IMMEDIATE`, foreign keys on).

## One transaction per request

Each U3 handler wraps all its reads and writes in one `store.inTransaction(fn)` call (synchronous `fn`, as built). `BEGIN IMMEDIATE` takes the write lock before the first read, so every check (drawn, count, email taken, the secret's kind) sees the state no other request can change until commit (NFR10.1-NFR10.4). With `synchronous = FULL`, the commit is on disk before the answer is sent (NFR7.1).

| Request | Inside the transaction |
|---------|------------------------|
| Join (public and organizer mode) | drawn? → count ≥ 20? → field rules → email taken? → insert guest, answers, secret |
| Field save | resolve secret → drawn? → field known? → rule → email taken (other guests only)? → update or insert |
| "Save changes" | resolve secret → drawn? → each known field: rule, email taken, save the passing ones |
| Withdraw | resolve secret (removed → redirect) → drawn? → `guests.removeGuest` → if the guest was the organizer's, `event.setTakingPart(false)` |

A thrown fault rolls the whole transaction back, so a withdrawal never leaves answers without a guest, a live link without a guest or take-part out of step (NFR7.2), and a "Save changes" post never saves half its fields (NFR7.3). The fault then follows the existing `failed` path.

## Answers that did not exist yet

`guests.updateField` for `answer-{questionId}` runs `INSERT … ON CONFLICT(guest_id, question_id) DO UPDATE SET text = excluded.text`, relying on the existing unique pair, so repeated saves leave one row (NFR7.4). A new answer id comes from the existing `makeUniqueToken`.

## The organizer's take-part on withdrawal

`event.setTakingPart` (built by U2) refuses once drawn; the withdraw handler checks drawn first, so in the open state it always succeeds inside the same transaction (BR3.2).

## Fault injection for tests

As U2 did, tests wrap a block function to throw after its first write (for example after deleting answers) and assert every row is unchanged afterwards.

## Graceful degradation

Without scripts, S5's form posts to `POST /p/{secret}` and Withdraw is a link to `GET /p/{secret}/withdraw`, a page with a plain form. With scripts, `site.js` hides "Save changes", turns the Withdraw link into a button that opens C-04, and autosaves. A background save that fails to reach the app uses `saveChange`'s existing "Not saved: something went wrong. Try again." with no retry.
