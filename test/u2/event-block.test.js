// Event block, U2 functions (contract C2 event; BR1.1, BR1.2, BR2.1-BR2.3,
// BR4.1, BR5.1, BR6.1).
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { makeBlocks, seedQuestions } from './helpers.js';

let blocks;
afterEach(async () => {
  await blocks.cleanup();
});

const LOCKED = { kind: 'not-allowed', reason: 'drawn', message: 'The draw has started. Everything is locked.' };
const tx = (fn) => blocks.store.inTransaction(fn);

async function withEvent(input = {}) {
  blocks = await makeBlocks();
  tx(() => blocks.event.createEvent({ name: 'Office Party', giftExpectations: 'About $20.', takingPart: 'no', ...input }));
}

test('setGiftExpectations trims and stores up to 2,000 code points and refuses 2,001 (BR1.2)', async () => {
  await withEvent();
  const atLimit = '🎁'.repeat(2000);
  const saved = tx(() => blocks.event.setGiftExpectations(`  ${atLimit}  `));
  assert.equal(saved.kind, 'ok');
  assert.equal(saved.event.giftExpectations, atLimit);
  const refused = tx(() => blocks.event.setGiftExpectations('x'.repeat(2001)));
  assert.deepEqual(refused, {
    kind: 'invalid',
    fields: [{ field: 'value', message: 'Not saved: gift expectations can be up to 2,000 characters.' }]
  });
  assert.equal(blocks.event.getEvent().giftExpectations, atLimit, 'the stored text is kept');
  assert.equal(tx(() => blocks.event.setGiftExpectations('')).event.giftExpectations, '', 'empty is allowed');
});

test('addQuestion stores at the highest position + 1 and answers the new question (BR2.1)', async () => {
  await withEvent();
  const first = tx(() => blocks.event.addQuestion('  Hobbies?  ', true));
  assert.equal(first.kind, 'ok');
  assert.match(first.question.questionId, /^[A-Za-z0-9_-]{22}$/);
  assert.deepEqual({ ...first.question, questionId: 'id' }, { questionId: 'id', text: 'Hobbies?', required: true, position: 1 });
  const second = tx(() => blocks.event.addQuestion('Allergies?', false));
  assert.equal(second.question.position, 2);
  tx(() => blocks.event.deleteQuestion(first.question.questionId));
  const third = tx(() => blocks.event.addQuestion('Colour?', true));
  assert.equal(third.question.position, 3, 'one more than the highest in use, not the count');
});

test('addQuestion refuses empty or over-200 wording and a 21st question (BR2.1, NFR9.1)', async () => {
  await withEvent();
  assert.deepEqual(tx(() => blocks.event.addQuestion('   ', true)), {
    kind: 'invalid',
    fields: [{ field: 'text', message: 'Not saved: a question needs some wording.' }]
  });
  assert.deepEqual(tx(() => blocks.event.addQuestion('q'.repeat(201), true)), {
    kind: 'invalid',
    fields: [{ field: 'text', message: 'Not saved: questions can be up to 200 characters.' }]
  });
  assert.equal(tx(() => blocks.event.addQuestion('q'.repeat(200), false)).kind, 'ok');
  for (let index = 2; index <= 20; index += 1) {
    assert.equal(tx(() => blocks.event.addQuestion(`Question ${index}?`, false)).kind, 'ok');
  }
  assert.deepEqual(tx(() => blocks.event.addQuestion('One more?', true)), {
    kind: 'not-allowed',
    reason: 'full',
    message: "You've reached the limit of 20 questions."
  });
  assert.equal(blocks.event.listQuestions().length, 20);
});

test('updateQuestion changes wording or the required flag and keeps the questionId (BR2.2)', async () => {
  await withEvent();
  const [questionId] = seedQuestions(blocks.store, [{ text: 'Hobbies?', required: true }]);
  const renamed = tx(() => blocks.event.updateQuestion(questionId, { text: ' Your hobbies? ' }));
  assert.deepEqual(renamed, { kind: 'ok', question: { questionId, text: 'Your hobbies?', required: true, position: 1 } });
  const optional = tx(() => blocks.event.updateQuestion(questionId, { required: false }));
  assert.deepEqual(optional.question, { questionId, text: 'Your hobbies?', required: false, position: 1 });
  assert.deepEqual(tx(() => blocks.event.updateQuestion(questionId, { text: '  ' })), {
    kind: 'invalid',
    fields: [{ field: 'text', message: 'Not saved: a question needs some wording.' }]
  });
  assert.equal(blocks.event.listQuestions()[0].text, 'Your hobbies?', 'the stored text is kept');
  assert.deepEqual(tx(() => blocks.event.updateQuestion('no-such-id', { text: 'X?' })), { kind: 'not-found' });
});

test('deleteQuestion removes it and the other positions stay (BR2.3)', async () => {
  await withEvent();
  const ids = seedQuestions(blocks.store, [
    { text: 'One?', required: true },
    { text: 'Two?', required: false },
    { text: 'Three?', required: true }
  ]);
  assert.deepEqual(tx(() => blocks.event.deleteQuestion(ids[1])), { kind: 'ok' });
  assert.deepEqual(blocks.event.listQuestions().map((q) => [q.text, q.position]), [['One?', 1], ['Three?', 3]]);
  assert.deepEqual(tx(() => blocks.event.deleteQuestion(ids[1])), { kind: 'not-found' });
});

test('setTakingPart stores the choice (BR4.1)', async () => {
  await withEvent({ takingPart: 'no' });
  assert.equal(tx(() => blocks.event.setTakingPart(true)).event.organizerTakesPart, true);
  assert.equal(blocks.event.getEvent().organizerTakesPart, true);
  assert.equal(tx(() => blocks.event.setTakingPart(false)).event.organizerTakesPart, false);
});

test('after lock() every U2 change is refused as drawn and stores nothing (BR6.1)', async () => {
  await withEvent();
  const [questionId] = seedQuestions(blocks.store, [{ text: 'Hobbies?', required: true }]);
  tx(() => blocks.event.lock());
  const before = { event: blocks.event.getEvent(), questions: blocks.event.listQuestions() };
  assert.deepEqual(tx(() => blocks.event.setGiftExpectations('Changed')), LOCKED);
  assert.deepEqual(tx(() => blocks.event.addQuestion('New?', true)), LOCKED);
  assert.deepEqual(tx(() => blocks.event.updateQuestion(questionId, { text: 'Changed?' })), LOCKED);
  assert.deepEqual(tx(() => blocks.event.deleteQuestion(questionId)), LOCKED);
  assert.deepEqual(tx(() => blocks.event.setTakingPart(true)), LOCKED);
  assert.deepEqual({ event: blocks.event.getEvent(), questions: blocks.event.listQuestions() }, before);
});

// Owner request 2026-12-24: several events at once replace BR1.3's one
// event (BR1.1).
test('createEvent stores a second event while one exists', async () => {
  await withEvent();
  const outcome = tx(() => blocks.event.createEvent({ name: 'Second', takingPart: 'yes' }));
  assert.equal(outcome.kind, 'ok');
  assert.equal(blocks.store.get('SELECT COUNT(*) AS n FROM event').n, 2);
});

test('deleteEvent removes the questions then the event; a new event can be created (BR5.1, NFR8.2)', async () => {
  await withEvent();
  seedQuestions(blocks.store, [{ text: 'Hobbies?', required: true }]);
  tx(() => blocks.event.lock());
  assert.deepEqual(tx(() => blocks.event.deleteEvent()), { kind: 'ok' }, 'allowed after the draw too');
  assert.equal(blocks.event.getEvent(), null);
  assert.equal(blocks.store.get('SELECT COUNT(*) AS n FROM question').n, 0);
  assert.deepEqual(tx(() => blocks.event.deleteEvent()), { kind: 'not-found' });
  assert.equal(tx(() => blocks.event.createEvent({ name: 'Next', takingPart: 'no' })).kind, 'ok');
});

test('without an event the U2 changes answer not-found', async () => {
  blocks = await makeBlocks();
  assert.deepEqual(tx(() => blocks.event.setGiftExpectations('x')), { kind: 'not-found' });
  assert.deepEqual(tx(() => blocks.event.addQuestion('x?', true)), { kind: 'not-found' });
  assert.deepEqual(tx(() => blocks.event.setTakingPart(true)), { kind: 'not-found' });
});
