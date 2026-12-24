// Event block: create once, lock once (BR1.3, BR1.4, BR1.5).
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { makeBlocks, realRandom } from './helpers/blocks.js';
import { seedQuestions } from './helpers/index.js';

let blocks;
afterEach(async () => {
  await blocks.cleanup();
});

const INPUT = { name: 'Office Party', giftExpectations: 'About $20.', takingPart: 'yes' };

test('createEvent stores an open event with a random 22-character id (BR1.3, BR2.1)', async () => {
  blocks = await makeBlocks();
  const outcome = blocks.store.inTransaction(() => blocks.event.createEvent(INPUT));
  assert.equal(outcome.kind, 'ok');
  assert.match(outcome.event.eventId, /^[A-Za-z0-9_-]{22}$/);
  assert.deepEqual(blocks.event.getEvent(), {
    eventId: outcome.event.eventId,
    name: 'Office Party',
    giftExpectations: 'About $20.',
    organizerTakesPart: true,
    status: 'open',
    createdAt: '2026-12-18T10:00:00.000Z',
    eventDate: null // owner request 2026-12-24: the optional party date
  });
});

test('createEvent trims the values it stores (BR1.1, BR1.2)', async () => {
  blocks = await makeBlocks();
  blocks.store.inTransaction(() =>
    blocks.event.createEvent({ name: '  Office Party ', giftExpectations: ' About $20. ', takingPart: 'no' })
  );
  const stored = blocks.event.getEvent();
  assert.equal(stored.name, 'Office Party');
  assert.equal(stored.giftExpectations, 'About $20.');
  assert.equal(stored.organizerTakesPart, false);
});

test('createEvent refuses invalid input as invalid and stores nothing (BR1.1, BR1.3)', async () => {
  blocks = await makeBlocks();
  const outcome = blocks.store.inTransaction(() =>
    blocks.event.createEvent({ name: ' ', giftExpectations: '', takingPart: undefined })
  );
  assert.deepEqual(outcome, {
    kind: 'invalid',
    fields: [
      { field: 'name', message: 'Error: Enter an event name.' },
      { field: 'takingPart', message: 'Error: Choose whether you take part.' }
    ]
  });
  assert.equal(blocks.event.getEvent(), null);
});

test('getEvent is null and isDrawn false before any event exists', async () => {
  blocks = await makeBlocks();
  assert.equal(blocks.event.getEvent(), null);
  assert.equal(blocks.event.isDrawn(), false);
});

// Owner request 2026-12-24: several events at once replace BR1.3's one
// event; a second event is refused only at the cap.
test('a second event is stored beside the first; at the cap it is refused as full', async () => {
  blocks = await makeBlocks();
  blocks.store.inTransaction(() => blocks.event.createEvent(INPUT));
  const second = blocks.store.inTransaction(() => blocks.event.createEvent({ ...INPUT, name: 'Another' }));
  assert.equal(second.kind, 'ok');
  assert.equal(second.event.name, 'Another');
  assert.equal(blocks.store.get('SELECT COUNT(*) AS n FROM event').n, 2);
  const { createEventBlock, EVENTS_FULL_MESSAGE } = await import('../../src/blocks/event.js');
  const capped = createEventBlock({ store: blocks.store, random: realRandom, now: () => '2026-12-18T10:00:00.000Z', maxEvents: 2 });
  assert.deepEqual(blocks.store.inTransaction(() => capped.createEvent({ ...INPUT, name: 'Third' })), {
    kind: 'not-allowed',
    reason: 'full',
    message: EVENTS_FULL_MESSAGE
  });
  assert.equal(blocks.store.get('SELECT COUNT(*) AS n FROM event').n, 2);
});

test('lock moves open to drawn once and refuses a second time (BR1.4)', async () => {
  blocks = await makeBlocks();
  blocks.store.inTransaction(() => blocks.event.createEvent(INPUT));
  assert.deepEqual(blocks.store.inTransaction(() => blocks.event.lock()), { kind: 'ok' });
  assert.equal(blocks.event.isDrawn(), true);
  assert.deepEqual(blocks.store.inTransaction(() => blocks.event.lock()), {
    kind: 'not-allowed',
    reason: 'already-drawn',
    message: 'The draw has started.'
  });
  assert.equal(blocks.event.getEvent().status, 'drawn');
});

test('lock without an event is not-found', async () => {
  blocks = await makeBlocks();
  assert.deepEqual(blocks.store.inTransaction(() => blocks.event.lock()), { kind: 'not-found' });
});

test('listQuestions returns the questions in position order', async () => {
  blocks = await makeBlocks();
  blocks.store.inTransaction(() => blocks.event.createEvent(INPUT));
  seedQuestions(blocks.store, [
    { text: 'Hobbies?', required: true },
    { text: 'Allergies?', required: false }
  ]);
  const questions = blocks.event.listQuestions();
  assert.deepEqual(
    questions.map(({ text, required, position }) => ({ text, required, position })),
    [
      { text: 'Hobbies?', required: true, position: 1 },
      { text: 'Allergies?', required: false, position: 2 }
    ]
  );
  assert.ok(questions.every((question) => typeof question.questionId === 'string'));
});
