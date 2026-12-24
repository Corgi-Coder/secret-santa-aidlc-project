// Pure question logic and the take-part status (BR2.1, BR2.4, BR4.3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { unansweredRequiredFrom, takePartStatus, nextPosition, MAX_QUESTIONS } from '../../src/logic/questions.js';

const questions = [
  { questionId: 'q1', text: 'Hobbies?', required: true, position: 1 },
  { questionId: 'q2', text: 'Allergies?', required: false, position: 2 },
  { questionId: 'q4', text: 'Colour?', required: true, position: 4 },
  { questionId: 'q3', text: 'Size?', required: true, position: 3 }
];

test('unansweredRequiredFrom lists required questions with no or empty answer, in position order (BR2.4)', () => {
  const answers = [
    { questionId: 'q1', text: 'Chess' },
    { questionId: 'q2', text: '' },
    { questionId: 'q4', text: '   ' }
  ];
  assert.deepEqual(unansweredRequiredFrom(questions, answers), ['q3', 'q4']);
});

test('unansweredRequiredFrom: all answered gives none; no questions gives none', () => {
  const answers = ['q1', 'q3', 'q4'].map((questionId) => ({ questionId, text: 'x' }));
  assert.deepEqual(unansweredRequiredFrom(questions, answers), []);
  assert.deepEqual(unansweredRequiredFrom([], []), []);
});

test('takePartStatus before the draw (BR4.3)', () => {
  assert.deepEqual(takePartStatus(true, true, false), { text: 'You have joined.', joinLink: false });
  assert.deepEqual(takePartStatus(true, false, false), { text: "You haven't joined yet.", joinLink: true });
  assert.equal(takePartStatus(false, false, false), null, 'nothing more for No');
});

test('takePartStatus after the draw reads from the joined state only (BR4.3)', () => {
  assert.deepEqual(takePartStatus(true, true, true), { text: 'You joined and are in the draw.', joinLink: false });
  assert.deepEqual(takePartStatus(true, false, true), { text: "You're not in the draw.", joinLink: false });
  assert.deepEqual(takePartStatus(false, false, true), { text: "You're not in the draw.", joinLink: false });
});

test('nextPosition is one more than the highest position in use, 1 for none (BR2.1)', () => {
  assert.equal(nextPosition([]), 1);
  assert.equal(nextPosition(questions), 5);
  assert.equal(MAX_QUESTIONS, 20);
});
