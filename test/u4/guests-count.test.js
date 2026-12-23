// guests.countMissingRequired() (BR2.2, NFR1.2, NFR6.2): how many guests
// still have a required question with no answer, an empty one or one of
// spaces only. One integer, never ids or names.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { makeBlocks } from '../u1/helpers/blocks.js';
import { seedGuests, seedQuestions } from './helpers.js';

let blocks;
beforeEach(async () => {
  blocks = await makeBlocks();
  blocks.store.inTransaction(() => blocks.event.createEvent({ name: 'Party', giftExpectations: '', takingPart: 'no' }));
});
afterEach(async () => {
  await blocks.cleanup();
});

const answer = (guestId, questionId, text) =>
  blocks.store.run(
    'INSERT INTO answer (answer_id, guest_id, question_id, text) VALUES (?, ?, ?, ?)',
    randomBytes(16).toString('base64url'),
    guestId,
    questionId,
    text
  );

const count = () => blocks.guests.countMissingRequired();

test('0 with no guests and 0 with no required questions (BR2.2)', () => {
  assert.equal(count(), 0);
  const [optional] = seedQuestions(blocks.store, [{ text: 'Allergies?', required: false }]);
  const [ana] = seedGuests(blocks.store, [{ name: 'Ana' }, { name: 'Ben' }]);
  answer(ana, optional, '');
  assert.equal(count(), 0);
});

test('counts a guest with no answer row for a required question (a question added after they joined)', () => {
  seedGuests(blocks.store, [{ name: 'Ana' }, { name: 'Ben' }]);
  seedQuestions(blocks.store, [{ text: 'Hobbies?', required: true }]);
  assert.equal(count(), 2);
});

test('counts an empty answer and a spaces-only answer as missing (BR2.2, as unansweredRequiredFrom)', () => {
  const [hobbies] = seedQuestions(blocks.store, [{ text: 'Hobbies?', required: true }]);
  const [ana, ben, cy] = seedGuests(blocks.store, [{ name: 'Ana' }, { name: 'Ben' }, { name: 'Cy' }]);
  answer(ana, hobbies, '');
  answer(ben, hobbies, '   \n\t');
  answer(cy, hobbies, 'Chess');
  assert.equal(count(), 2);
});

test('does not count a guest who answered every required question; optional ones are ignored', () => {
  const [hobbies, size, allergies] = seedQuestions(blocks.store, [
    { text: 'Hobbies?', required: true },
    { text: 'Size?', required: true },
    { text: 'Allergies?', required: false }
  ]);
  const [ana, ben] = seedGuests(blocks.store, [{ name: 'Ana' }, { name: 'Ben' }]);
  answer(ana, hobbies, 'Chess');
  answer(ana, size, 'M');
  answer(ana, allergies, '');
  answer(ben, hobbies, 'Golf'); // Size missing
  assert.equal(count(), 1);
});

test('a guest missing several required answers counts once', () => {
  seedQuestions(blocks.store, [{ text: 'Hobbies?', required: true }, { text: 'Size?', required: true }]);
  seedGuests(blocks.store, [{ name: 'Ana' }]);
  assert.equal(count(), 1);
});

test('answers one integer only, never ids or names (NFR1.2)', () => {
  seedQuestions(blocks.store, [{ text: 'Hobbies?', required: true }]);
  seedGuests(blocks.store, [{ name: 'Ana' }]);
  const value = count();
  assert.equal(typeof value, 'number');
  assert.ok(Number.isInteger(value));
});
