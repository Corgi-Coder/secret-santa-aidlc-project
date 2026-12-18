// Event block: create once, lock once (BR1.3, BR1.4, BR1.5).
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { makeBlocks } from './helpers/blocks.js';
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
    createdAt: '2026-12-18T10:00:00.000Z'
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

test('a second event is refused as event-exists and nothing changes (BR1.3)', async () => {
  blocks = await makeBlocks();
  blocks.store.inTransaction(() => blocks.event.createEvent(INPUT));
  const outcome = blocks.store.inTransaction(() =>
    blocks.event.createEvent({ ...INPUT, name: 'Another' })
  );
  assert.deepEqual(outcome, {
    kind: 'not-allowed',
    reason: 'event-exists',
    message: 'An event is already set up.'
  });
  assert.equal(blocks.store.get('SELECT COUNT(*) AS n FROM event').n, 1);
  assert.equal(blocks.event.getEvent().name, 'Office Party');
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
