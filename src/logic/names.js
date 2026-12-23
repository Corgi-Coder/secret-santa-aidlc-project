// Who has joined: name ordering (BR3.1, Q1). Pure; the collator is passed in
// (NFR12.2), so every device sees the server's one order.

// BR3.1: one fixed, locale-neutral collation that ignores case and accents.
// Made once at start-up (performance-design.md).
export function createNameCollator() {
  return new Intl.Collator('und', { sensitivity: 'base' });
}

// Alphabetical by name, then earlier joiners first on equal names (Q1).
// Returns a new array; `guests` is [{ name, joinedAt }].
export function orderNames(guests, collator) {
  return [...guests].sort(
    (a, b) => collator.compare(a.name, b.name) || (a.joinedAt < b.joinedAt ? -1 : a.joinedAt > b.joinedAt ? 1 : 0)
  );
}
