// The secure random source and the integer helper (TS4, NFR2.1, NFR12.2).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSecureRandom, randomInt } from '../../src/random.js';

test('bytes come from the secure source with the asked length', () => {
  const random = createSecureRandom();
  const first = random.bytes(16);
  assert.equal(first.length, 16);
  assert.notDeepEqual(first, random.bytes(16));
});

test('float stays in [0, 1)', () => {
  const random = createSecureRandom();
  for (let i = 0; i < 2000; i += 1) {
    const value = random.float();
    assert.ok(value >= 0 && value < 1, `out of range: ${value}`);
  }
});

test('randomInt maps [0, 1) onto 0..n-1 and never reaches n', () => {
  assert.equal(randomInt(() => 0, 5), 0);
  assert.equal(randomInt(() => 0.5, 5), 2);
  assert.equal(randomInt(() => 0.999999, 5), 4);
  assert.equal(randomInt(() => 1, 5), 4); // a faulty source cannot go out of range
});
