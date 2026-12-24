// Draw block: store one Match per giver, lock, read only the giver's match
// (BR4.3, BR4.4, BR1.4).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { makeBlocks, rotate } from './helpers/blocks.js';
import { seedQuestions } from './helpers/index.js';

let blocks;
let questionIds;
let calls;
beforeEach(async () => {
  calls = [];
  blocks = await makeBlocks({
    computeMatches: (ids, random) => {
      calls.push({ ids, random });
      return rotate(ids);
    }
  });
  blocks.store.inTransaction(() =>
    blocks.event.createEvent({ name: 'Party', giftExpectations: 'About $20.', takingPart: 'no' })
  );
  questionIds = seedQuestions(blocks.store, [
    { text: 'Hobbies?', required: true },
    { text: 'Allergies?', required: false }
  ]);
});
afterEach(async () => {
  await blocks.cleanup();
});

function join(name, answers) {
  const email = `${name.toLowerCase()}@example.com`;
  return blocks.store.inTransaction(() => blocks.guests.join({ name, email, answers })).guest.guestId;
}

test('runDraw stores one match per giver and locks the event in one step (BR4.3)', () => {
  const ana = join('Ana', { [questionIds[0]]: 'Chess' });
  const ben = join('Ben', { [questionIds[0]]: 'Cooking' });
  const cy = join('Cy', { [questionIds[0]]: 'Running' });
  assert.deepEqual(blocks.store.inTransaction(() => blocks.draw.runDraw()), { kind: 'ok' });
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].ids, [ana, ben, cy]);
  assert.equal(typeof calls[0].random, 'function');
  const rows = blocks.store.all('SELECT giver_guest_id, recipient_guest_id FROM "match" ORDER BY giver_guest_id');
  assert.equal(rows.length, 3);
  assert.equal(blocks.event.isDrawn(), true);
});

// U4 BR1.1 raised the minimum from 2 to 3: the draws below have a third guest.
test('a second draw is refused as already-drawn and changes nothing', () => {
  join('Ana', { [questionIds[0]]: 'Chess' });
  join('Ben', { [questionIds[0]]: 'Cooking' });
  join('Cy', { [questionIds[0]]: 'Running' });
  blocks.store.inTransaction(() => blocks.draw.runDraw());
  const outcome = blocks.store.inTransaction(() => blocks.draw.runDraw());
  assert.equal(outcome.kind, 'not-allowed');
  assert.equal(outcome.reason, 'already-drawn');
  assert.equal(calls.length, 1);
  assert.equal(blocks.store.get('SELECT COUNT(*) AS n FROM "match"').n, 3);
});

test('fewer than 3 guests is refused as too-few and the event stays open', () => {
  join('Ana', { [questionIds[0]]: 'Chess' });
  join('Ben', { [questionIds[0]]: 'Cooking' });
  const outcome = blocks.store.inTransaction(() => blocks.draw.runDraw());
  assert.equal(outcome.kind, 'not-allowed');
  assert.equal(outcome.reason, 'too-few');
  assert.equal(calls.length, 0);
  assert.equal(blocks.event.isDrawn(), false);
});

test('a fault while storing matches rolls back the lock too', () => {
  join('Ana', { [questionIds[0]]: 'Chess' });
  join('Ben', { [questionIds[0]]: 'Cooking' });
  join('Cy', { [questionIds[0]]: 'Running' });
  calls = null; // the spy now throws when called
  assert.throws(() => blocks.store.inTransaction(() => blocks.draw.runDraw()));
  assert.equal(blocks.event.isDrawn(), false);
  assert.equal(blocks.store.get('SELECT COUNT(*) AS n FROM "match"').n, 0);
});

test('matchFor gives only the giver\'s recipient, the expectations and answers in order (BR4.4)', () => {
  const ana = join('Ana', { [questionIds[0]]: 'Chess', [questionIds[1]]: 'Nuts' });
  const ben = join('Ben', { [questionIds[0]]: 'Cooking' });
  const cy = join('Cy', { [questionIds[0]]: 'Running' });
  blocks.store.inTransaction(() => blocks.draw.runDraw());
  assert.deepEqual(blocks.draw.matchFor(ana), {
    recipientName: 'Ben',
    giftExpectations: 'About $20.',
    answers: [
      { question: 'Hobbies?', text: 'Cooking' },
      { question: 'Allergies?', text: '(No answer)' }
    ]
  });
  assert.equal(blocks.draw.matchFor(ben).recipientName, 'Cy'); // rotate: Ana → Ben → Cy → Ana
  assert.equal(blocks.draw.matchFor(cy).recipientName, 'Ana');
});

test('matchFor is null before the draw and for an unknown giver', () => {
  const ana = join('Ana', { [questionIds[0]]: 'Chess' });
  assert.equal(blocks.draw.matchFor(ana), null);
  assert.equal(blocks.draw.matchFor('nobody'), null);
});
