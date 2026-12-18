// computeMatches: a fair derangement from the random source passed in
// (BR4.1, BR4.2, NFR12.2).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeMatches, MAX_SHUFFLES } from '../../src/logic/matches.js';
import { fixedRandom } from './helpers/index.js';

// A small seeded generator (mulberry32) so runs are repeatable.
function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const idsOf = (count) => Array.from({ length: count }, (_, index) => `g${index + 1}`);

test('every size from 2 to 20 gives a derangement: one giver and one recipient each, never self (BR4.1)', () => {
  for (let count = 2; count <= 20; count += 1) {
    const ids = idsOf(count);
    const pairs = computeMatches(ids, seeded(count));
    assert.equal(pairs.length, count);
    assert.deepEqual(pairs.map((pair) => pair.giver), ids);
    assert.deepEqual(pairs.map((pair) => pair.recipient).sort(), [...ids].sort());
    assert.ok(pairs.every((pair) => pair.giver !== pair.recipient), `self-match for ${count}`);
  }
});

test('the same random sequence gives the same matches (BR4.2)', () => {
  const ids = idsOf(8);
  const seq = [0.12, 0.87, 0.45, 0.33, 0.71, 0.05, 0.64, 0.29, 0.91];
  assert.deepEqual(computeMatches(ids, fixedRandom(seq).float), computeMatches(ids, fixedRandom(seq).float));
});

test('both derangements of 3 come up about equally often over many seeded runs (BR4.2)', () => {
  const counts = new Map();
  const runs = 6000;
  for (let seed = 1; seed <= runs; seed += 1) {
    const key = computeMatches(['a', 'b', 'c'], seeded(seed)).map((pair) => pair.recipient).join('');
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  assert.deepEqual([...counts.keys()].sort(), ['bca', 'cab']);
  for (const count of counts.values()) {
    assert.ok(Math.abs(count - runs / 2) < runs * 0.05, `uneven count ${count}`);
  }
});

test('two people always buy for each other', () => {
  assert.deepEqual(computeMatches(['a', 'b'], seeded(7)), [
    { giver: 'a', recipient: 'b' },
    { giver: 'b', recipient: 'a' }
  ]);
});

test('fewer than 2 ids is refused', () => {
  assert.throws(() => computeMatches([], seeded(1)), /at least 2/);
  assert.throws(() => computeMatches(['a'], seeded(1)), /at least 2/);
});

test('a random source that always keeps the order fails after 1,000 shuffles', () => {
  let calls = 0;
  const stuck = () => {
    calls += 1;
    return 0.999999; // Fisher-Yates then always swaps an item with itself
  };
  assert.equal(MAX_SHUFFLES, 1000);
  assert.throws(() => computeMatches(idsOf(4), stuck), /1000 shuffles/);
  assert.equal(calls, 1000 * 3);
});
