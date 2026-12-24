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
  return [...guests].sort((a, b) => collator.compare(a.name, b.name) || byJoinTime(a, b));
}

// Earlier joiners first; rows without a join time keep their given order.
function byJoinTime(a, b) {
  if (a.joinedAt === undefined || b.joinedAt === undefined) {
    return 0;
  }
  return a.joinedAt < b.joinedAt ? -1 : a.joinedAt > b.joinedAt ? 1 : 0;
}

// U5 BR1.1, AC6.1.2: the "Lost a link?" picker. The order of Who has joined
// (name, ignoring case and accents), then email with the same collator, so
// two guests with the same name are told apart, then join time. Returns a
// new array; `rows` is [{ guestId, name, email, joinedAt? }]. The sort is
// stable, so rows given in join order stay in it when nothing else differs.
export function orderForPicker(rows, collator) {
  return [...rows].sort((a, b) => collator.compare(a.name, b.name) || collator.compare(a.email, b.email) || byJoinTime(a, b));
}
