# Logical Components: U3 Joining and entries

Inputs: the other files in this folder, `functional-design/functional-spec.md` and the code U1 and U2 built.

U3 adds no new building block; it extends the existing ones.

| Component | File | U3 change | Requirement IDs |
|-----------|------|-----------|-----------------|
| Server shell | `src/server.js` | `guestRoute` guard (Pattern 1 of security-design.md) for routes marked `guest: true` | NFR2.1-NFR2.5, NFR10.4 |
| Guests block | `src/blocks/guests.js` | `join` adds the 20-person check after drawn; new `updateField(guestId, field, value)`; new `saveEntry(guestId, form)` for "Save changes"; `countGuests` reused | NFR7.3, NFR7.4, NFR9.1, NFR10.1, NFR10.2 |
| Event block | `src/blocks/event.js` | none; `setTakingPart(false)` reused on organizer withdrawal | NFR7.2 |
| Access block | `src/blocks/access.js` | none; `resolve` already answers `{ kind: 'removed' }` | NFR2.1 |
| Pure logic | `src/logic/validate.js`, new `src/logic/entry.js` | per-field rule (`validateField`), joined-count wording (`joinedCountText`), known-field picking for a "Save changes" form (`pickEntryFields`) | NFR9.1, NFR12.2 |
| Pages | `src/pages/event-page.js`, new `entry-edit.js`, new `withdraw.js`, new `removed.js`, `routes.js` | S3 count and full state; S5 with autosave fields and the no-script form; withdraw confirmation page; S7b; the new routes | NFR1.1, NFR1.2, NFR3.1, NFR4.1, NFR5.1 |
| Page script | `public/site.js` | `wireEntry` (autosave per field with `saveChange` and `serialSaver`, hides "Save changes") and `wireWithdraw` (C-04 via `wireDialog`) | NFR3.1, NFR4.1 |
| Styles | `public/site.css` | the S5 status line and the full message reuse existing classes; only small additions if needed | NFR5.1 |

The U1 read-only entry page (`src/pages/entry.js`) is replaced by the editable S5 in `entry-edit.js`; its "Needs an answer" behaviour moves with it.

```mermaid
flowchart LR
  B[Browser] -->|/e/ join| R[routes.js]
  B -->|/p/ ...| G[guestRoute guard]
  G --> R
  R -->|one transaction| GU[guests block]
  R --> EV[event block]
  GU --> AC[access block]
  GU --> V[logic/validate + logic/entry]
```

Text fallback: the browser reaches the routes either directly (the public join) or through the `guestRoute` guard (every `/p/` address). Each route runs one transaction that calls the guests block (which uses the access block and the pure logic) and the event block.
