# Unit Dependencies

Inputs: `unit-of-work.md`, `inception/domain-design/components.md` and the answers in `units-generation-questions.md` (Q4 = A, Q5 = B). This file describes which Unit needs which; the build order after U1 is chosen in Delivery Planning.

## Dependency Graph

```mermaid
graph TD
  U2[U2 Event setup] --> U1[U1 Walking skeleton]
  U3[U3 Joining and entries] --> U1
  U4[U4 Draw rules] --> U1
  U5[U5 Links and recovery] --> U1
```

Text fallback: U2, U3, U4 and U5 each depend on U1. U1 depends on nothing. There are no other edges and no cycles.

```yaml
units:
  - name: u1-walking-skeleton
    kind: service
    depends_on: []
  - name: u2-event-setup
    kind: service
    depends_on: [u1-walking-skeleton]
  - name: u3-joining-and-entries
    kind: service
    depends_on: [u1-walking-skeleton]
  - name: u4-draw-rules
    kind: service
    depends_on: [u1-walking-skeleton]
  - name: u5-links-and-recovery
    kind: service
    depends_on: [u1-walking-skeleton]
```

## Why Each Edge Exists

| Unit | Depends on | Because its code or tests need |
|------|-----------|--------------------------------|
| U2 | U1 | The program, data store, Event block with its lock, organizer page frame and the join route the organizer-mode join reuses |
| U3 | U1 | The join form, Guests block, personal links and the draw (for "closed after the draw" and the entry link showing the match) |
| U4 | U1 | The pure draw, the one-step store-and-lock and the organizer page |
| U5 | U1 | Access with its secrets, the organizer page and guest list |

## Why There Are No Edges Between U2-U5

Each later Unit tests the after-the-draw lock only for the actions it builds itself (Q5), so none needs another later Unit's code. Shared files they all touch (the organizer page and the event page) are extended in separate sections; when two of them are built at the same time, the second to merge resolves edits in those files.

## Integration Points

All Units run in one program and share one data store (ADR-005). They meet at:

| Integration point | Kind | Units |
|-------------------|------|-------|
| Calls between the five blocks (Event, Guests, Draw, Access, Pages) | in-program calls | all |
| The data store and its all-or-nothing transactions | shared data | all |
| The open/drawn status checked before every change | shared data | all |
| The organizer page (S2) sections | shared screen | U1, U2, U4, U5 |
| The event page (S3) | shared screen | U1, U3 |
| Personal link resolution | in-program call to Access | U1, U3, U5 |

## Parallel Development

After U1, the set {U2, U3, U4, U5} has no edges inside it, so they can be built in any order or at the same time. Every topological order starts with U1.

## Walking Skeleton

U1 is the first Unit in every valid order and is the integrated slice: it runs on its own as the full journey (create, join from another device, draw, see match) using the core path of every block, with questions and answers seeded in its tests. Later Units only add to it.
