// The "Lost a link?" picker order (BR1.1, AC6.1.2; performance-design.md):
// by name ignoring case and accents, then by email, then by join time.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { orderForPicker, createNameCollator } from '../../src/logic/names.js';

const collator = createNameCollator();
const row = (name, email, joinedAt = '2026-12-18T10:00:00.000Z') => ({ guestId: `id-${name}-${email}`, name, email, joinedAt });

test('by name, ignoring case and accents (BR1.1, U2 BR3.1)', () => {
  const ordered = orderForPicker([row('Omar', 'o@example.com'), row('émile', 'e@example.com'), row('ana', 'a@example.com'), row('Dev', 'd@example.com')], collator);
  assert.deepEqual(ordered.map((guest) => guest.name), ['ana', 'Dev', 'émile', 'Omar']);
});

test('two guests named Alex are told apart and ordered by email (AC6.1.2)', () => {
  const ordered = orderForPicker([row('Alex', 'zed@example.com'), row('alex', 'amy@example.com'), row('Ben', 'b@example.com')], collator);
  assert.deepEqual(ordered.map((guest) => guest.email), ['amy@example.com', 'zed@example.com', 'b@example.com']);
});

test('equal name and email fall back to join time, earlier first', () => {
  const later = row('Alex', 'alex@example.com', '2026-12-18T11:00:00.000Z');
  const earlier = row('Alex', 'ALEX@example.com', '2026-12-18T09:00:00.000Z');
  assert.deepEqual(orderForPicker([later, earlier], collator), [earlier, later]);
});

test('rows without a join time keep their given order when name and email are equal', () => {
  const first = { guestId: '1', name: 'Alex', email: 'a@example.com' };
  const second = { guestId: '2', name: 'Alex', email: 'a@example.com' };
  assert.deepEqual(orderForPicker([first, second], collator), [first, second]);
});

test('returns a new array and leaves the given one alone', () => {
  const rows = [row('Ben', 'b@example.com'), row('Ana', 'a@example.com')];
  const copy = [...rows];
  const ordered = orderForPicker(rows, collator);
  assert.notEqual(ordered, rows);
  assert.deepEqual(rows, copy);
});

test('an empty list gives an empty list', () => {
  assert.deepEqual(orderForPicker([], collator), []);
});
