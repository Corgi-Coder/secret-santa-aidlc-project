// Smoke test: proves the unit-scoped test command runs (NFR12.3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixedRandom } from './helpers/index.js';

test('the test runner runs and the fixed random source repeats', () => {
  const first = fixedRandom([0.1, 0.5, 0.9]);
  const second = fixedRandom([0.1, 0.5, 0.9]);
  assert.deepEqual([first.float(), first.float(), first.float(), first.float()], [0.1, 0.5, 0.9, 0.1]);
  assert.deepEqual(second.bytes(3), Buffer.from([25, 128, 230]));
});

test('fixedRandom refuses an empty sequence', () => {
  assert.throws(() => fixedRandom([]), TypeError);
});
