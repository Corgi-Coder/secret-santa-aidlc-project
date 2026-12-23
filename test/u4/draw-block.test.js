// Draw block with U4's rules (BR1.1, BR3.1, NFR7.1, NFR7.2; AC4.1.1, AC4.1.2,
// AC4.5.1): at least 3 people, once only, all or nothing, on disk.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openStore } from '../../src/store.js';
import { createAccessBlock } from '../../src/blocks/access.js';
import { createEventBlock } from '../../src/blocks/event.js';
import { createGuestsBlock } from '../../src/blocks/guests.js';
import { createDrawBlock } from '../../src/blocks/draw.js';
import { computeMatches } from '../../src/logic/matches.js';
import { realRandom, rotate } from '../u1/helpers/blocks.js';
import { seedGuests } from './helpers.js';

const now = () => '2026-12-22T10:00:00.000Z';

let dir;
let dbPath;
let blocks;
let matcher; // the computeMatches the draw block calls; a test may swap it

// The four blocks over the store at dbPath, as the server wires them.
function openBlocks() {
  const store = openStore(dbPath);
  const access = createAccessBlock({ store, random: realRandom, now });
  const event = createEventBlock({ store, random: realRandom, now });
  const guests = createGuestsBlock({ store, random: realRandom, now, event, access });
  const draw = createDrawBlock({ store, random: realRandom, now, event, guests, computeMatches: (ids, random) => matcher(ids, random) });
  return { store, event, guests, draw };
}

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'santa-u4-draw-'));
  dbPath = join(dir, 'santa.db');
  matcher = rotate;
  blocks = openBlocks();
  blocks.store.inTransaction(() => blocks.event.createEvent({ name: 'Party', giftExpectations: '', takingPart: 'no' }));
});
afterEach(async () => {
  blocks.store.close();
  await rm(dir, { recursive: true, force: true, maxRetries: 5 });
});

const runDraw = () => blocks.store.inTransaction(() => blocks.draw.runDraw());
const matches = () => blocks.store.all('SELECT giver_guest_id, recipient_guest_id FROM "match" ORDER BY giver_guest_id').map((row) => ({ ...row }));
const status = () => blocks.store.get('SELECT status FROM event').status;
const addGuests = (count) => seedGuests(blocks.store, Array.from({ length: count }, (_, index) => ({ name: `Guest ${index}` })));

test('with 2 guests the draw is refused too-few with "At least 3 people must join first" and writes nothing (BR1.1, AC4.1.1)', () => {
  addGuests(2);
  let called = false;
  matcher = (ids) => {
    called = true;
    return rotate(ids);
  };
  assert.deepEqual(runDraw(), { kind: 'not-allowed', reason: 'too-few', message: 'At least 3 people must join first' });
  assert.equal(called, false, 'no matching with too few people');
  assert.deepEqual(matches(), []);
  assert.equal(status(), 'open');
});

test('with 0 or 1 guests the draw is refused too-few as well (BR1.1)', () => {
  assert.equal(runDraw().reason, 'too-few');
  addGuests(1);
  assert.equal(runDraw().reason, 'too-few');
  assert.equal(status(), 'open');
});

test('with 3 guests the draw writes 3 matches and locks the event (BR1.1, AC4.1.2)', () => {
  const ids = addGuests(3);
  assert.deepEqual(runDraw(), { kind: 'ok' });
  const rows = matches();
  assert.equal(rows.length, 3);
  assert.deepEqual(rows.map((row) => row.giver_guest_id).sort(), [...ids].sort());
  assert.equal(status(), 'drawn');
});

test('a second draw is refused already-drawn and the matches are unchanged (BR3.1, AC4.5.1)', () => {
  addGuests(4);
  runDraw();
  const before = matches();
  const outcome = runDraw();
  assert.equal(outcome.kind, 'not-allowed');
  assert.equal(outcome.reason, 'already-drawn');
  assert.deepEqual(matches(), before);
});

test('a fault after the first match insert leaves zero matches and the event open; the next draw succeeds (NFR7.2)', () => {
  addGuests(3);
  // The second pair repeats the first giver, so its insert fails part-way.
  matcher = (ids) => [{ giver: ids[0], recipient: ids[1] }, { giver: ids[0], recipient: ids[2] }];
  assert.throws(() => runDraw());
  assert.deepEqual(matches(), []);
  assert.equal(status(), 'open');
  matcher = computeMatches; // the real matching
  assert.deepEqual(runDraw(), { kind: 'ok' });
  assert.equal(matches().length, 3);
});

test('a match row keeps only two guest ids and a time: no new personal data (NFR8.1)', () => {
  addGuests(3);
  runDraw();
  const row = blocks.store.get('SELECT * FROM "match"');
  assert.deepEqual(Object.keys(row).sort(), ['drawn_at', 'giver_guest_id', 'recipient_guest_id']);
  assert.equal(row.drawn_at, now());
});

test('a finished draw survives closing and reopening the store (NFR7.1)', () => {
  addGuests(3);
  runDraw();
  const before = matches();
  blocks.store.close();
  blocks = openBlocks();
  assert.deepEqual(matches(), before);
  assert.equal(status(), 'drawn');
});
