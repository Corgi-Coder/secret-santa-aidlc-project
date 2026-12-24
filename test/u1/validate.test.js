// Field validation: limits in code points after trimming, exact mockup
// messages (BR1.1, BR1.2, BR3.1-BR3.3, NFR9.1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateEventInput,
  validateJoinInput,
  emailKey,
  countChars
} from '../../src/logic/validate.js';

const TREE = '\u{1F384}'; // one character a person sees, two UTF-16 units

test('countChars counts code points, not UTF-16 units', () => {
  assert.equal(countChars(TREE.repeat(3)), 3);
  assert.equal(countChars(''), 0);
});

test('a valid event is trimmed and its take-part choice read (BR1.1, BR1.2)', () => {
  assert.deepEqual(
    validateEventInput({ name: '  Office Party  ', giftExpectations: '  About $20.\n', takingPart: 'yes' }),
    { ok: true, value: { name: 'Office Party', giftExpectations: 'About $20.', organizerTakesPart: true } }
  );
  assert.deepEqual(validateEventInput({ name: 'P', takingPart: 'no' }), {
    ok: true,
    value: { name: 'P', giftExpectations: '', organizerTakesPart: false }
  });
});

test('event name: empty and over 60 characters are refused with the exact messages (BR1.1)', () => {
  assert.deepEqual(validateEventInput({ name: '   ', takingPart: 'no' }).errors, [
    { field: 'name', message: 'Error: Enter an event name.' }
  ]);
  assert.equal(validateEventInput({ name: TREE.repeat(60), takingPart: 'no' }).ok, true);
  assert.deepEqual(validateEventInput({ name: TREE.repeat(61), takingPart: 'no' }).errors, [
    { field: 'name', message: 'Error: Event names can be up to 60 characters.' }
  ]);
});

test('gift expectations over 2,000 characters are refused (BR1.2)', () => {
  assert.equal(validateEventInput({ name: 'P', giftExpectations: 'x'.repeat(2000), takingPart: 'no' }).ok, true);
  assert.deepEqual(
    validateEventInput({ name: 'P', giftExpectations: ` ${'x'.repeat(2001)} `, takingPart: 'no' }).errors,
    [{ field: 'giftExpectations', message: 'Error: Gift expectations can be up to 2,000 characters.' }]
  );
});

test('a missing or unknown take-part choice is refused, and every error is listed in field order', () => {
  assert.deepEqual(validateEventInput({ name: 'P' }).errors, [
    { field: 'takingPart', message: 'Error: Choose whether you take part.' }
  ]);
  assert.deepEqual(validateEventInput({ name: '', giftExpectations: 'x'.repeat(2001), takingPart: 'maybe' }).errors, [
    { field: 'name', message: 'Error: Enter an event name.' },
    { field: 'giftExpectations', message: 'Error: Gift expectations can be up to 2,000 characters.' },
    { field: 'takingPart', message: 'Error: Choose whether you take part.' }
  ]);
});

const QUESTIONS = [
  { questionId: 'q1', text: 'Hobbies?', required: true, position: 1 },
  { questionId: 'q2', text: 'Allergies?', required: false, position: 2 }
];

test('a valid join is trimmed and gets a lower-cased email key (BR3.2)', () => {
  assert.deepEqual(
    validateJoinInput(
      { name: ' Ana ', email: ' Ana@Example.COM ', answers: { q1: ' Chess ', q9: 'ignored' } },
      QUESTIONS
    ),
    {
      ok: true,
      value: {
        name: 'Ana',
        email: 'Ana@Example.COM',
        emailKey: 'ana@example.com',
        answers: { q1: 'Chess', q2: '' }
      }
    }
  );
  assert.equal(emailKey(' Ana@Example.COM '), 'ana@example.com');
});

test('guest name: empty and over 60 are refused (BR3.1)', () => {
  const base = { email: 'ana@example.com', answers: { q1: 'x' } };
  assert.deepEqual(validateJoinInput({ ...base, name: '' }, QUESTIONS).errors, [
    { field: 'name', message: 'Error: Enter your name.' }
  ]);
  assert.equal(validateJoinInput({ ...base, name: 'n'.repeat(60) }, QUESTIONS).ok, true);
  assert.deepEqual(validateJoinInput({ ...base, name: 'n'.repeat(61) }, QUESTIONS).errors, [
    { field: 'name', message: 'Error: Names can be up to 60 characters.' }
  ]);
});

test('email: empty, malformed and over 254 are refused (BR3.2)', () => {
  const check = (email) => validateJoinInput({ name: 'Ana', email, answers: { q1: 'x' } }, QUESTIONS);
  const enter = [{ field: 'email', message: 'Error: Enter an email like name@example.com.' }];
  for (const bad of ['', '   ', 'ana', 'ana@example', '@example.com', 'ana@', 'a na@example.com', 'ana@@example.com']) {
    assert.deepEqual(check(bad).errors, enter, `accepted ${JSON.stringify(bad)}`);
  }
  const local = 'a'.repeat(64);
  const at254 = `${local}@${'d'.repeat(254 - 64 - 1 - 4)}.com`;
  assert.equal(at254.length, 254);
  assert.equal(check(at254).ok, true);
  assert.deepEqual(check(`a${at254}`).errors, [
    { field: 'email', message: 'Error: Emails can be up to 254 characters.' }
  ]);
});

test('answers: a required one must be given, every one is at most 1,000 (BR3.3)', () => {
  const check = (answers) => validateJoinInput({ name: 'Ana', email: 'ana@example.com', answers }, QUESTIONS);
  assert.deepEqual(check({ q1: '   ' }).errors, [{ field: 'answer-q1', message: 'Error: Answer this question.' }]);
  assert.deepEqual(check({}).errors, [{ field: 'answer-q1', message: 'Error: Answer this question.' }]);
  assert.equal(check({ q1: 'x'.repeat(1000), q2: 'y'.repeat(1000) }).ok, true);
  assert.deepEqual(check({ q1: 'x', q2: 'y'.repeat(1001) }).errors, [
    { field: 'answer-q2', message: 'Error: Answers can be up to 1,000 characters.' }
  ]);
});

test('non-string input is treated as empty, never as code', () => {
  assert.deepEqual(validateJoinInput({ name: undefined, email: null, answers: null }, QUESTIONS).errors, [
    { field: 'name', message: 'Error: Enter your name.' },
    { field: 'email', message: 'Error: Enter an email like name@example.com.' },
    { field: 'answer-q1', message: 'Error: Answer this question.' }
  ]);
});
