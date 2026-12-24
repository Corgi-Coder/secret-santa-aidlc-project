// Pure draw rules (NFR12.2; BR1.1, BR2.1, BR2.2, C-07) and the missing-answers
// count (BR2.2, NFR1.2).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MIN_PARTICIPANTS,
  TOO_FEW_MESSAGE,
  drawBarState,
  readyText,
  drawConfirmText,
  missingAnswersText
} from '../../src/logic/draw-rules.js';
import { countMissingRequiredFrom, unansweredRequiredFrom } from '../../src/logic/questions.js';

test('the minimum is 3 and the too-few text is the mockup\'s, with no full stop (BR1.1)', () => {
  assert.equal(MIN_PARTICIPANTS, 3);
  assert.equal(TOO_FEW_MESSAGE, 'At least 3 people must join first');
});

test('drawBarState: too-few for 0-2, ready for 3-20, locked once drawn whatever the count (C-07)', () => {
  for (const count of [0, 1, 2]) {
    assert.equal(drawBarState({ count, drawn: false }), 'too-few', String(count));
  }
  for (const count of [3, 4, 19, 20]) {
    assert.equal(drawBarState({ count, drawn: false }), 'ready', String(count));
  }
  for (const count of [0, 2, 3, 20]) {
    assert.equal(drawBarState({ count, drawn: true }), 'locked', String(count));
  }
});

test('readyText gives "<n> people are in." (C-07)', () => {
  assert.equal(readyText(3), '3 people are in.');
  assert.equal(readyText(20), '20 people are in.');
});

test('drawConfirmText gives the mockup\'s "Start the draw?" body (BR2.1, AC4.2.1)', () => {
  assert.equal(
    drawConfirmText(6),
    "6 people will each get someone to buy for. After this, nobody can join, edit or withdraw, the expectations and questions are locked, and the draw can't be redone."
  );
  assert.ok(drawConfirmText(3).startsWith('3 people will each get someone to buy for.'));
});

test('missingAnswersText: empty for 0, the one-person sentence for 1, the "<k> people" sentence for 2 or more (BR2.2)', () => {
  assert.equal(missingAnswersText(0), '');
  assert.equal(missingAnswersText(1), "1 person hasn't answered every required question. Their giver will see (No answer).");
  assert.equal(missingAnswersText(2), "2 people haven't answered every required question. Their givers will see (No answer).");
  assert.equal(missingAnswersText(20), "20 people haven't answered every required question. Their givers will see (No answer).");
});

test('countMissingRequiredFrom agrees with unansweredRequiredFrom for each guest (BR2.2)', () => {
  const questions = [
    { questionId: 'q1', required: true, position: 1 },
    { questionId: 'q2', required: false, position: 2 },
    { questionId: 'q3', required: true, position: 3 }
  ];
  const answers = [
    { guestId: 'ana', questionId: 'q1', text: 'Chess' },
    { guestId: 'ana', questionId: 'q3', text: 'M' },
    { guestId: 'ben', questionId: 'q1', text: '  ' },
    { guestId: 'ben', questionId: 'q3', text: 'L' },
    { guestId: 'cy', questionId: 'q2', text: 'Nuts' },
    { guestId: 'gone', questionId: 'q1', text: '' } // not in the guest list: ignored
  ];
  const guestIds = ['ana', 'ben', 'cy', 'dee'];
  const expected = guestIds.filter((guestId) =>
    unansweredRequiredFrom(questions, answers.filter((answer) => answer.guestId === guestId)).length > 0
  ).length;
  assert.equal(expected, 3);
  assert.equal(countMissingRequiredFrom(guestIds, questions, answers), expected);
  assert.equal(countMissingRequiredFrom([], questions, answers), 0);
  assert.equal(countMissingRequiredFrom(guestIds, questions.filter((question) => !question.required), answers), 0);
});
