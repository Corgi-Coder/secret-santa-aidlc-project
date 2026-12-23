// Guests block for U3 (contract C2 guests): the 20-person limit in join,
// updateField and saveEntry (BR1.2, BR1.3, BR2.2-BR2.5, NFR7.4, NFR9.1).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { makeBlocks, seedGuests } from '../u2/helpers.js';

const FULL = { kind: 'not-allowed', reason: 'full', message: 'This event is full (20 people).' };
const LOCKED = { kind: 'not-allowed', reason: 'drawn', message: 'Not saved: The draw has started. Everything is locked.' };
const TAKEN = { kind: 'not-allowed', reason: 'email-taken', message: 'Not saved: This email has already joined.' };
const invalid = (field, message) => ({ kind: 'invalid', fields: [{ field, message }] });

let blocks;
let required;
let optional;
const tx = (fn) => blocks.store.inTransaction(fn);
const join = (input) => tx(() => blocks.guests.join(input));
const update = (guestId, field, value) => tx(() => blocks.guests.updateField(guestId, field, value));

beforeEach(async () => {
  blocks = await makeBlocks();
  tx(() => blocks.event.createEvent({ name: 'Office Party', giftExpectations: '', takingPart: 'no' }));
  required = tx(() => blocks.event.addQuestion('Hobbies?', true)).question.questionId;
  optional = tx(() => blocks.event.addQuestion('Allergies?', false)).question.questionId;
});
afterEach(async () => {
  await blocks.cleanup();
});

const sally = () => join({ name: 'Sally', email: 'sally@example.com', answers: { [required]: 'Chess', [optional]: '' } });
const count = () => blocks.store.get('SELECT COUNT(*) AS n FROM guest').n;
const stored = (guestId) => blocks.store.get('SELECT name, email, email_key FROM guest WHERE guest_id = ?', guestId);
const answerRows = (guestId, questionId) =>
  blocks.store.all('SELECT text FROM answer WHERE guest_id = ? AND question_id = ?', guestId, questionId).map((row) => row.text);

// ---- join (BR1.2, BR1.3) ---------------------------------------------------
test('join with 19 joined adds the 20th; with 20 joined it is refused full and nothing is saved (BR1.3)', () => {
  seedGuests(blocks.store, Array.from({ length: 19 }, (_, index) => ({ name: `Guest ${index}`, isOrganizer: index === 0 })));
  assert.equal(sally().kind, 'ok');
  assert.equal(count(), 20);
  assert.deepEqual(join({ name: 'Tom', email: 'tom@example.com', answers: { [required]: 'Golf' } }), FULL);
  assert.equal(count(), 20);
});

test('the full check runs after drawn and before the field rules (BR1.3, BR1.4)', () => {
  seedGuests(blocks.store, Array.from({ length: 20 }, (_, index) => ({ name: `Guest ${index}` })));
  assert.deepEqual(join({ name: '', email: 'not-an-email', answers: {} }), FULL, 'bad fields still answer full');
  tx(() => blocks.event.lock());
  assert.equal(join({ name: '', email: '', answers: {} }).reason, 'drawn', 'drawn comes first');
});

test('join refuses an email that joined, in another case and with spaces (BR1.2)', () => {
  sally();
  const outcome = join({ name: 'Sal', email: ' Sally@Example.com ', answers: { [required]: 'Golf' } });
  assert.deepEqual(outcome, {
    kind: 'not-allowed',
    reason: 'email-taken',
    message: 'This email has already joined. Use your personal link, or ask the organizer to send it again.'
  });
  assert.equal(count(), 1);
});

// ---- updateField (BR2.2, BR2.3, BR2.5, NFR7.4, NFR9.1) -----------------------
test('updateField trims and stores the name, the email with its key, and an answer', () => {
  const { guest } = sally();
  assert.deepEqual(update(guest.guestId, 'name', '  Sally Smith  '), { kind: 'ok', value: 'Sally Smith' });
  assert.deepEqual(update(guest.guestId, 'email', ' Sally.Smith@Example.com '), { kind: 'ok', value: 'Sally.Smith@Example.com' });
  assert.deepEqual(update(guest.guestId, `answer-${required}`, ' Pottery '), { kind: 'ok', value: 'Pottery' });
  assert.deepEqual({ ...stored(guest.guestId) }, { name: 'Sally Smith', email: 'Sally.Smith@Example.com', email_key: 'sally.smith@example.com' });
  assert.deepEqual(answerRows(guest.guestId, required), ['Pottery']);
});

test('updateField refuses each rule with "Not saved: " and the S3 message, keeping the stored value (BR2.2, NFR9.1)', () => {
  const { guest } = sally();
  const cases = [
    ['name', '   ', 'Not saved: Enter your name.'],
    ['name', 'n'.repeat(61), 'Not saved: Names can be up to 60 characters.'],
    ['email', 'sally-at-example', 'Not saved: Enter an email like name@example.com.'],
    ['email', `${'e'.repeat(243)}@example.com`, 'Not saved: Emails can be up to 254 characters.'],
    [`answer-${required}`, '  ', 'Not saved: Answer this question.'],
    [`answer-${required}`, 'a'.repeat(1001), 'Not saved: Answers can be up to 1,000 characters.'],
    ['name', 42, 'Not saved: Enter your name.'],
    [`answer-${optional}`, null, 'Not saved: Answer this question.']
  ];
  for (const [field, value, message] of cases) {
    assert.deepEqual(update(guest.guestId, field, value), invalid(field, message), `${field} ${String(value).slice(0, 12)}`);
  }
  assert.deepEqual({ ...stored(guest.guestId) }, { name: 'Sally', email: 'sally@example.com', email_key: 'sally@example.com' });
  assert.deepEqual(answerRows(guest.guestId, required), ['Chess']);
});

test('limits count code points: 60 emoji names and 1,000 emoji answers are saved (NFR9.1)', () => {
  const { guest } = sally();
  assert.equal(update(guest.guestId, 'name', '🎁'.repeat(60)).kind, 'ok');
  assert.equal(update(guest.guestId, `answer-${required}`, '🎄'.repeat(1000)).kind, 'ok');
  assert.equal(update(guest.guestId, 'name', '🎁'.repeat(61)).kind, 'invalid');
});

test('an empty optional answer is allowed; the own email in another case is allowed (BR2.2, BR2.3)', () => {
  const { guest } = sally();
  assert.deepEqual(update(guest.guestId, `answer-${optional}`, '   '), { kind: 'ok', value: '' });
  assert.deepEqual(update(guest.guestId, 'email', 'SALLY@example.com'), { kind: 'ok', value: 'SALLY@example.com' });
});

test('another guest\'s email is refused email-taken and nothing changes (BR2.3)', () => {
  const { guest } = sally();
  join({ name: 'Ben', email: 'ben@example.com', answers: { [required]: 'Golf' } });
  assert.deepEqual(update(guest.guestId, 'email', ' BEN@example.com '), TAKEN);
  assert.equal(stored(guest.guestId).email, 'sally@example.com');
});

test('an answer to a question added after the join is created, then replaced, leaving one row (BR2.2, NFR7.4)', () => {
  const { guest } = sally();
  const later = tx(() => blocks.event.addQuestion('Colour?', true)).question.questionId;
  assert.deepEqual(answerRows(guest.guestId, later), []);
  assert.deepEqual(update(guest.guestId, `answer-${later}`, 'Red'), { kind: 'ok', value: 'Red' });
  assert.deepEqual(update(guest.guestId, `answer-${later}`, 'Blue'), { kind: 'ok', value: 'Blue' });
  assert.deepEqual(answerRows(guest.guestId, later), ['Blue']);
  assert.deepEqual(tx(() => blocks.guests.unansweredRequired(guest.guestId)), []);
});

test('an unknown field, a deleted question or an unknown guest answers not-found (NFR3.2)', () => {
  const { guest } = sally();
  for (const field of ['nickname', 'answer-', 'answer-<b>', `answer-${required}x`, 'guest_id']) {
    assert.deepEqual(update(guest.guestId, field, 'x'), { kind: 'not-found' }, field);
  }
  tx(() => {
    blocks.guests.removeAnswersFor(optional);
    blocks.event.deleteQuestion(optional);
  });
  assert.deepEqual(update(guest.guestId, `answer-${optional}`, 'x'), { kind: 'not-found' });
  assert.deepEqual(update('nobody', 'name', 'x'), { kind: 'not-found' });
});

test('after the draw every field save is refused drawn and nothing changes (BR2.5, AC4.4.1)', () => {
  const { guest } = sally();
  tx(() => blocks.event.lock());
  assert.deepEqual(update(guest.guestId, 'name', 'Changed'), LOCKED);
  assert.deepEqual(update(guest.guestId, 'nickname', 'x'), LOCKED, 'drawn comes before the field lookup');
  assert.equal(stored(guest.guestId).name, 'Sally');
});

// ---- saveEntry (BR2.4) ---------------------------------------------------------
test('saveEntry saves each passing field and returns the refusals per field (BR2.4, Q2)', () => {
  const { guest } = sally();
  join({ name: 'Ben', email: 'ben@example.com', answers: { [required]: 'Golf' } });
  const outcome = tx(() =>
    blocks.guests.saveEntry(guest.guestId, {
      name: ' Sally S ',
      email: 'ben@example.com',
      [`answer-${required}`]: '',
      [`answer-${optional}`]: 'Nuts'
    })
  );
  assert.deepEqual(outcome, {
    kind: 'ok',
    refusals: [
      { field: 'email', kind: 'not-allowed', reason: 'email-taken', message: 'Not saved: This email has already joined.' },
      { field: `answer-${required}`, kind: 'invalid', message: 'Not saved: Answer this question.' }
    ]
  });
  assert.deepEqual({ ...stored(guest.guestId) }, { name: 'Sally S', email: 'sally@example.com', email_key: 'sally@example.com' });
  assert.deepEqual(answerRows(guest.guestId, required), ['Chess']);
  assert.deepEqual(answerRows(guest.guestId, optional), ['Nuts']);
});

test('saveEntry with every field passing has no refusals; after the draw nothing is saved (BR2.4, BR2.5)', () => {
  const { guest } = sally();
  assert.deepEqual(tx(() => blocks.guests.saveEntry(guest.guestId, { name: 'Sal' })), { kind: 'ok', refusals: [] });
  tx(() => blocks.event.lock());
  assert.deepEqual(tx(() => blocks.guests.saveEntry(guest.guestId, { name: 'Changed' })), LOCKED);
  assert.equal(stored(guest.guestId).name, 'Sal');
  assert.deepEqual(tx(() => blocks.guests.saveEntry('nobody', { name: 'x' })).kind, 'not-allowed');
});
