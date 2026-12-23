# Entities: U5 Links and recovery

Inputs: `inception/domain-design/components.md` (entity ownership), `inception/contract-design/contract-summary.md` (C2 `personalSecretFor`, `organizerSecret`, `isHostRequest`; C3 stored data), `inception/requirements-analysis/requirements.md` (FR2.5, FR7.1, NFR1, NFR2), the records U1-U4 created (as built in `src/store.js`) and `functional-design-questions.md` (Q1-Q3). U5 adds no new record kind, field, key or index. It reads Guest and LinkSecret, and adds one value that is never stored: the facts about a request that decide whether it came from the hosting computer.

```yaml
entities:
  - name: Guest
    owner: Guests
    description: Read by U5 to fill the guest picker (name, email) and to name the guest in the personal-link dialog (as built).
    identifier: guestId
    attributes:
      - { name: guestId, type: text, required: true, unique: true }
      - { name: name, type: text, required: true, constraints: "1-60 characters (NFR9), shown as plain text" }
      - { name: email, type: text, required: true, constraints: "up to 254 characters, shown as plain text" }
      - { name: isOrganizer, type: boolean, required: true, default: false, constraints: "the organizer's own entry is listed like any other" }
    relationships:
      - { to: LinkSecret, cardinality: "1 to 0..1 live guest secret", direction: "Guest → LinkSecret" }

  - name: LinkSecret
    owner: Access
    description: The secret part of every link (as built). U5 reads the one organizer secret and the live personal secret of a chosen guest; it never creates, changes or removes one.
    identifier: secret
    attributes:
      - { name: secret, type: text, required: true, unique: true, constraints: "22 characters, 128 random bits (NFR2)" }
      - { name: kind, type: enum, required: true, allowed: [organizer, guest, removed] }
      - { name: subjectId, type: text, required: false, references: Guest.guestId, constraints: "set for guest and removed; empty for organizer" }
    entity_constraints:
      - While an event exists there is exactly one secret of kind organizer (as built by U1).
      - A Guest has at most one secret of kind guest; a withdrawn Guest has only a removed marker, which opens nothing (as built by U3).

  - name: RequestFacts
    owner: Access
    description: Not stored. The facts the server reads from each request so that Access can decide whether it was made on the hosting computer (ADR-004).
    attributes:
      - { name: listener, type: enum, required: true, allowed: [main, host], constraints: "which of the two ports received it" }
      - { name: remoteAddress, type: text, required: true }
      - { name: hostHeader, type: text, required: false }
      - { name: headerNames, type: list of text, required: true, constraints: "lower-cased names of every request header; isHostRequest finds forwarding headers among them" }
      - { name: boundPort, type: integer, required: true, constraints: "the port the host-only listener actually bound" }
```

## Summary

- Guest and LinkSecret are read only. The picker needs every Guest's id, name and email; the dialog needs one Guest's name and its live guest secret.
- A personal link is the base address, `/p/` and the guest's live secret, built the same way as on S4. The organizer link is the base address, `/o/` and the organizer secret, as on S2.
- RequestFacts is never written anywhere: not to the data file, not to the error log.
- No stored-data change, so no upgrade step is needed (C3 rule).
