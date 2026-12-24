// Pure entry logic (NFR12.2): the joined-count wording, the known fields of
// a "Save changes" form, the per-field rule and the field-name lookup
// (BR1.1, BR2.2, BR2.4, Q3, NFR3.2, NFR9.1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { joinedCountText, pickEntryFields, parseFieldName } from '../../src/logic/entry.js';
import { validateField, validateJoinInput } from '../../src/logic/validate.js';

const QUESTIONS = [
  { questionId: 'q1', text: 'Hobbies?', required: true, position: 1 },
  { questionId: 'q2', text: 'Allergies?', required: false, position: 2 }
];

test('joinedCountText: "No one has joined yet.", "1 person …", "6 people …" (BR1.1, Q3)', () => {
  assert.equal(joinedCountText(0), 'No one has joined yet.');
  assert.equal(joinedCountText(1), '1 person has joined so far.');
  assert.equal(joinedCountText(6), '6 people have joined so far.');
  assert.equal(joinedCountText(20), '20 people have joined so far.');
});

test('pickEntryFields keeps only name, email and the answers of current questions, in question order (NFR3.2, BR2.4)', () => {
  const form = new URLSearchParams([
    ['answer-q2', 'Nuts'],
    ['guest_id', 'someone-else'],
    ['answer-q9', 'old question'],
    ['email', 'ana@example.com'],
    ['name', 'Ana'],
    ['answer-q1', 'Chess'],
    ['answer-', 'x']
  ]);
  const picked = pickEntryFields(form, QUESTIONS);
  assert.deepEqual(picked, { name: 'Ana', email: 'ana@example.com', 'answer-q1': 'Chess', 'answer-q2': 'Nuts' });
  assert.deepEqual(Object.keys(picked), ['name', 'email', 'answer-q1', 'answer-q2']);
});

test('pickEntryFields leaves out a field the form does not carry', () => {
  assert.deepEqual(pickEntryFields(new URLSearchParams('name=Ana'), QUESTIONS), { name: 'Ana' });
  assert.deepEqual(pickEntryFields(new URLSearchParams(''), QUESTIONS), {});
});

test('validateField trims and answers the value to store', () => {
  assert.deepEqual(validateField('name', '  Ana  '), { ok: true, value: 'Ana' });
  assert.deepEqual(validateField('email', ' Ana@Example.com '), { ok: true, value: 'Ana@Example.com' });
  assert.deepEqual(validateField('answer', ' Chess ', QUESTIONS[0]), { ok: true, value: 'Chess' });
  assert.deepEqual(validateField('answer', '   ', QUESTIONS[1]), { ok: true, value: '' }, 'an optional answer may be empty');
});

test('validateField answers the S3 message for each rule (BR2.2, NFR9.1)', () => {
  const cases = [
    ['name', '', undefined, 'Error: Enter your name.'],
    ['name', 'n'.repeat(61), undefined, 'Error: Names can be up to 60 characters.'],
    ['email', '', undefined, 'Error: Enter an email like name@example.com.'],
    ['email', 'ana@example', undefined, 'Error: Enter an email like name@example.com.'],
    ['email', `${'e'.repeat(243)}@example.com`, undefined, 'Error: Emails can be up to 254 characters.'],
    ['answer', '', QUESTIONS[0], 'Error: Answer this question.'],
    ['answer', 'a'.repeat(1001), QUESTIONS[1], 'Error: Answers can be up to 1,000 characters.']
  ];
  for (const [field, value, question, message] of cases) {
    assert.deepEqual(validateField(field, value, question), { ok: false, message }, `${field} ${value.slice(0, 10)}`);
  }
});

test('validateField counts code points: limit-length emoji pass, one more fails; non-strings get the empty message (NFR9.1)', () => {
  assert.equal(validateField('name', '🎅'.repeat(60)).ok, true);
  assert.equal(validateField('name', '🎅'.repeat(61)).ok, false);
  assert.equal(validateField('answer', '🎄'.repeat(1000), QUESTIONS[0]).ok, true);
  assert.equal(validateField('answer', '🎄'.repeat(1001), QUESTIONS[0]).ok, false);
  assert.equal(validateField('email', `${'é'.repeat(242)}@example.com`).ok, true, '254 code points');
  assert.deepEqual(validateField('name', 7), { ok: false, message: 'Error: Enter your name.' });
  assert.deepEqual(validateField('answer', null, QUESTIONS[1]), { ok: false, message: 'Error: Answer this question.' });
});

test('validateJoinInput still gives the same messages through validateField', () => {
  const checked = validateJoinInput({ name: '', email: 'x', answers: { q2: 'a'.repeat(1001) } }, QUESTIONS);
  assert.deepEqual(checked.errors, [
    { field: 'name', message: 'Error: Enter your name.' },
    { field: 'email', message: 'Error: Enter an email like name@example.com.' },
    { field: 'answer-q1', message: 'Error: Answer this question.' },
    { field: 'answer-q2', message: 'Error: Answers can be up to 1,000 characters.' }
  ]);
});

test('parseFieldName answers name, email, the current question, or null for anything else (NFR3.2)', () => {
  assert.deepEqual(parseFieldName('name', QUESTIONS), { kind: 'name' });
  assert.deepEqual(parseFieldName('email', QUESTIONS), { kind: 'email' });
  assert.deepEqual(parseFieldName('answer-q2', QUESTIONS), { kind: 'answer', questionId: 'q2', question: QUESTIONS[1] });
  for (const field of ['answer-<b>', 'answer-', 'answer-q3', 'answer-Q1', 'Name', 'guest_id', '', undefined, 42]) {
    assert.equal(parseFieldName(field, QUESTIONS), null, String(field));
  }
});
