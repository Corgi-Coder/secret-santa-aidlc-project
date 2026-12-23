// U2 limits in validate.js: code points after trimming, exact messages
// (NFR9.1, BR1.2, BR2.1, BR2.2).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateGiftExpectations, validateQuestionText, MESSAGES } from '../../src/logic/validate.js';

test('gift expectations: up to 2,000 code points after trimming, empty allowed (BR1.2)', () => {
  assert.deepEqual(validateGiftExpectations(`  ${'x'.repeat(2000)}  `), { ok: true, value: 'x'.repeat(2000) });
  assert.deepEqual(validateGiftExpectations(''), { ok: true, value: '' });
  assert.deepEqual(validateGiftExpectations('x'.repeat(2001)), {
    ok: false,
    errors: [{ field: 'value', message: 'Not saved: gift expectations can be up to 2,000 characters.' }]
  });
});

test('gift expectations: 2,000 emoji fit although they are 4,000 UTF-16 units (NFR9.1)', () => {
  const gifts = '🎁'.repeat(2000);
  assert.equal(gifts.length, 4000);
  assert.equal(validateGiftExpectations(gifts).ok, true);
  assert.equal(validateGiftExpectations(`${gifts}🎁`).ok, false);
});

test('question wording: 1-200 code points after trimming (BR2.1)', () => {
  assert.deepEqual(validateQuestionText('  Hobbies?  '), { ok: true, value: 'Hobbies?' });
  assert.equal(validateQuestionText('q'.repeat(200)).ok, true);
  assert.equal(validateQuestionText('🎄'.repeat(200)).ok, true);
  assert.deepEqual(validateQuestionText('q'.repeat(201)), {
    ok: false,
    errors: [{ field: 'text', message: 'Not saved: questions can be up to 200 characters.' }]
  });
});

test('question wording: empty after trimming is refused with the wording message (BR2.2)', () => {
  for (const empty of ['', '   ', undefined, 42]) {
    assert.deepEqual(validateQuestionText(empty), {
      ok: false,
      errors: [{ field: 'text', message: 'Not saved: a question needs some wording.' }]
    });
  }
});

test('the U2 messages are the approved wording', () => {
  assert.equal(MESSAGES.giftExpectationsNotSaved, 'Not saved: gift expectations can be up to 2,000 characters.');
  assert.equal(MESSAGES.questionEmpty, 'Not saved: a question needs some wording.');
  assert.equal(MESSAGES.questionLong, 'Not saved: questions can be up to 200 characters.');
});
