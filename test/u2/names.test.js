// orderNames: alphabetical ignoring case and accents, then join time (BR3.1,
// Q1). Pure; the collator is passed in (NFR12.2).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { orderNames, createNameCollator } from '../../src/logic/names.js';

const collator = createNameCollator();
const at = (minute) => `2026-12-18T10:${String(minute).padStart(2, '0')}:00.000Z`;

test('names sort alphabetically ignoring case (BR3.1)', () => {
  const ordered = orderNames([
    { name: 'chloe', joinedAt: at(1) },
    { name: 'Ben', joinedAt: at(2) },
    { name: 'ana', joinedAt: at(3) }
  ], collator);
  assert.deepEqual(ordered.map((guest) => guest.name), ['ana', 'Ben', 'chloe']);
});

test('accents are ignored: "Émile" sorts with "Emile", before "Eve" (BR3.1)', () => {
  const ordered = orderNames([
    { name: 'Eve', joinedAt: at(1) },
    { name: 'Émile', joinedAt: at(2) },
    { name: 'Dev', joinedAt: at(3) }
  ], collator);
  assert.deepEqual(ordered.map((guest) => guest.name), ['Dev', 'Émile', 'Eve']);
});

test('names equal ignoring case and accents keep join order (Q1 tiebreak)', () => {
  const ordered = orderNames([
    { name: 'Ána', joinedAt: at(3) },
    { name: 'ana', joinedAt: at(1) },
    { name: 'Ana', joinedAt: at(2) },
    { name: 'Emile', joinedAt: at(5) },
    { name: 'Émile', joinedAt: at(4) }
  ], collator);
  assert.deepEqual(ordered.map((guest) => guest.name), ['ana', 'Ana', 'Ána', 'Émile', 'Emile']);
});

test('an empty list gives an empty list, and the input is not changed', () => {
  assert.deepEqual(orderNames([], collator), []);
  const input = [{ name: 'Ben', joinedAt: at(1) }, { name: 'Ana', joinedAt: at(2) }];
  orderNames(input, collator);
  assert.deepEqual(input.map((guest) => guest.name), ['Ben', 'Ana']);
});

test('the collator compares at base strength only', () => {
  assert.equal(collator.compare('Émile', 'emile'), 0);
  assert.equal(collator.resolvedOptions().sensitivity, 'base');
});
