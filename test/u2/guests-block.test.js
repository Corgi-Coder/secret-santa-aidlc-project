// Guests block, U2 functions (contract C2 guests; BR2.3, BR2.4, BR3.1,
// BR4.2, BR5.1, NFR1.1).
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { makeBlocks, seedQuestions } from './helpers.js';

let blocks;
afterEach(async () => {
  await blocks.cleanup();
});

const tx = (fn) => blocks.store.inTransaction(fn);

async function withEvent(now) {
  blocks = await makeBlocks(now ? { now } : {});
  tx(() => blocks.event.createEvent({ name: 'Office Party', takingPart: 'no' }));
}

const join = (name, answers = {}, options) =>
  tx(() => blocks.guests.join({ name, email: `${name.toLowerCase()}@example.com`, answers }, options));

test('listNames returns only { name, joinedAt } in join order (NFR1.1, BR3.1)', async () => {
  let tick = 0;
  await withEvent(() => `2026-12-18T10:00:0${tick++}.000Z`);
  const ben = join('Ben').guest;
  const ana = join('Ana').guest;
  assert.deepEqual(blocks.guests.listNames(), [
    { name: 'Ben', joinedAt: ben.joinedAt },
    { name: 'Ana', joinedAt: ana.joinedAt }
  ]);
  assert.ok(ben.joinedAt < ana.joinedAt);
});

test('removeAnswersFor removes that question\'s answers only (BR2.3)', async () => {
  await withEvent();
  const [hobbies, allergies] = seedQuestions(blocks.store, [
    { text: 'Hobbies?', required: true },
    { text: 'Allergies?', required: false }
  ]);
  const ana = join('Ana', { [hobbies]: 'Chess', [allergies]: 'Nuts' }).guest.guestId;
  assert.deepEqual(tx(() => blocks.guests.removeAnswersFor(hobbies)), { kind: 'ok' });
  assert.deepEqual(blocks.guests.getAnswers(ana), [{ questionId: allergies, text: 'Nuts' }]);
});

test('removeAnswersFor is refused after the draw (BR6.1)', async () => {
  await withEvent();
  const [hobbies] = seedQuestions(blocks.store, [{ text: 'Hobbies?', required: true }]);
  join('Ana', { [hobbies]: 'Chess' });
  tx(() => blocks.event.lock());
  assert.equal(tx(() => blocks.guests.removeAnswersFor(hobbies)).reason, 'drawn');
  assert.equal(blocks.store.get('SELECT COUNT(*) AS n FROM answer').n, 1);
});

test('answeredQuestionIds lists the questions with at least one non-empty answer (C-04 text)', async () => {
  await withEvent();
  const [hobbies, allergies, colour] = seedQuestions(blocks.store, [
    { text: 'Hobbies?', required: true },
    { text: 'Allergies?', required: false },
    { text: 'Colour?', required: false }
  ]);
  join('Ana', { [hobbies]: 'Chess', [allergies]: '', [colour]: '' });
  join('Ben', { [hobbies]: 'Golf', [allergies]: 'Nuts', [colour]: '' });
  assert.deepEqual(new Set(blocks.guests.answeredQuestionIds()), new Set([hobbies, allergies]));
});

test('organizerGuest is none until the organizer-mode join, which sets is_organizer (BR4.2, ADR-006)', async () => {
  await withEvent();
  join('Ana');
  assert.equal(blocks.guests.organizerGuest(), null, 'an ordinary join never marks the organizer');
  const joined = join('Olga', {}, { asOrganizer: true });
  assert.equal(joined.kind, 'ok');
  assert.equal(joined.guest.isOrganizer, true);
  assert.deepEqual(blocks.guests.organizerGuest(), joined.guest);
  const second = join('Otto', {}, { asOrganizer: true });
  assert.equal(second.kind, 'not-allowed');
  assert.equal(second.reason, 'organizer-joined');
  assert.equal(blocks.guests.countGuests(), 2);
});

test('unansweredRequired lists required questions with no or empty answer in position order, including later ones (BR2.4)', async () => {
  await withEvent();
  const [hobbies, allergies] = seedQuestions(blocks.store, [
    { text: 'Hobbies?', required: true },
    { text: 'Allergies?', required: false }
  ]);
  const ana = join('Ana', { [hobbies]: 'Chess', [allergies]: '' }).guest.guestId;
  assert.deepEqual(blocks.guests.unansweredRequired(ana), []);
  const colour = tx(() => blocks.event.addQuestion('Colour?', true)).question.questionId;
  tx(() => blocks.event.updateQuestion(allergies, { required: true }));
  assert.deepEqual(blocks.guests.unansweredRequired(ana), [allergies, colour]);
  assert.equal(blocks.store.get('SELECT COUNT(*) AS n FROM answer').n, 2, 'no answer was touched (Q2)');
});

test('clearAll removes answers then guests (BR5.1)', async () => {
  await withEvent();
  const [hobbies] = seedQuestions(blocks.store, [{ text: 'Hobbies?', required: true }]);
  join('Ana', { [hobbies]: 'Chess' });
  join('Ben', { [hobbies]: 'Golf' });
  assert.deepEqual(tx(() => blocks.guests.clearAll()), { kind: 'ok' });
  assert.equal(blocks.store.get('SELECT COUNT(*) AS n FROM guest').n, 0);
  assert.equal(blocks.store.get('SELECT COUNT(*) AS n FROM answer').n, 0);
});
