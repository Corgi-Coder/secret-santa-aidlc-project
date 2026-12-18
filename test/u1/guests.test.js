// Guests block: join, email key, remove (BR3.4, BR3.5, BR3.6, BR1.5).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { makeBlocks } from './helpers/blocks.js';
import { seedQuestions } from './helpers/index.js';

let blocks;
let questionIds;
beforeEach(async () => {
  blocks = await makeBlocks();
  blocks.store.inTransaction(() =>
    blocks.event.createEvent({ name: 'Party', giftExpectations: '', takingPart: 'no' })
  );
  questionIds = seedQuestions(blocks.store, [
    { text: 'Hobbies?', required: true },
    { text: 'Allergies?', required: false }
  ]);
});
afterEach(async () => {
  await blocks.cleanup();
});

function join(name, email, answers = { [questionIds[0]]: 'Chess' }) {
  return blocks.store.inTransaction(() => blocks.guests.join({ name, email, answers }));
}

test('join stores the guest, every answer and the personal secret together (BR3.4)', () => {
  const outcome = join('Ana', 'Ana@Example.com');
  assert.equal(outcome.kind, 'ok');
  assert.match(outcome.personalSecret, /^[A-Za-z0-9_-]{22}$/);
  const { guestId } = outcome.guest;
  assert.deepEqual(blocks.access.resolve(outcome.personalSecret), { kind: 'guest', guestId });
  assert.deepEqual(blocks.guests.getGuest(guestId), {
    guestId,
    name: 'Ana',
    email: 'Ana@Example.com',
    isOrganizer: false,
    joinedAt: '2026-12-18T10:00:00.000Z'
  });
  // A blank optional answer is stored as empty text, in question order.
  assert.deepEqual(blocks.guests.getAnswers(guestId), [
    { questionId: questionIds[0], text: 'Chess' },
    { questionId: questionIds[1], text: '' }
  ]);
  assert.equal(blocks.store.get('SELECT email_key FROM guest').email_key, 'ana@example.com');
});

test('a second join with the same email key is refused and the guest exists once (BR3.5)', () => {
  join('Ana', 'ana@example.com');
  const outcome = join('Ana again', ' ANA@example.COM ');
  assert.deepEqual(outcome, {
    kind: 'not-allowed',
    reason: 'email-taken',
    message: 'This email has already joined. Use your personal link, or ask the organizer to send it again.'
  });
  assert.equal(blocks.guests.countGuests(), 1);
  assert.equal(blocks.store.get('SELECT COUNT(*) AS n FROM link_secret').n, 1);
});

test('join after the draw is refused as drawn and stores nothing (BR1.5)', () => {
  blocks.store.inTransaction(() => blocks.event.lock());
  const outcome = join('Ben', 'ben@example.com');
  assert.equal(outcome.kind, 'not-allowed');
  assert.equal(outcome.reason, 'drawn');
  assert.equal(blocks.guests.countGuests(), 0);
});

test('join refuses invalid input as invalid against the stored questions (BR3.1-BR3.3)', () => {
  const outcome = blocks.store.inTransaction(() =>
    blocks.guests.join({ name: '', email: 'not-an-email', answers: {} })
  );
  assert.deepEqual(outcome, {
    kind: 'invalid',
    fields: [
      { field: 'name', message: 'Error: Enter your name.' },
      { field: 'email', message: 'Error: Enter an email like name@example.com.' },
      { field: `answer-${questionIds[0]}`, message: 'Error: Answer this question.' }
    ]
  });
  assert.equal(blocks.guests.countGuests(), 0);
});

test('join stores trimmed values', () => {
  const outcome = join('  Ana  ', ' ana@example.com ', { [questionIds[0]]: '  Chess  ' });
  assert.equal(outcome.guest.name, 'Ana');
  assert.equal(outcome.guest.email, 'ana@example.com');
  assert.equal(blocks.guests.getAnswers(outcome.guest.guestId)[0].text, 'Chess');
});

test('join after the draw is refused as drawn even when the input is invalid (BR1.5)', () => {
  blocks.store.inTransaction(() => blocks.event.lock());
  const outcome = blocks.store.inTransaction(() => blocks.guests.join({ name: '', email: '', answers: {} }));
  assert.equal(outcome.reason, 'drawn');
});

test('join with no event is not-found', async () => {
  await blocks.cleanup();
  blocks = await makeBlocks();
  const outcome = blocks.store.inTransaction(() =>
    blocks.guests.join({ name: 'Ana', email: 'ana@example.com', answers: {} })
  );
  assert.deepEqual(outcome, { kind: 'not-found' });
});

test('listGuests and countGuests give names and emails, never answers', () => {
  join('Ana', 'ana@example.com');
  join('Ben', 'ben@example.com');
  assert.equal(blocks.guests.countGuests(), 2);
  const listed = blocks.guests.listGuests();
  assert.deepEqual(listed.map((guest) => guest.name), ['Ana', 'Ben']);
  assert.deepEqual(Object.keys(listed[0]).sort(), ['email', 'guestId', 'isOrganizer', 'name']);
});

test('removeGuest removes the answers and the guest and revokes the secret (BR3.6, BR2.6)', () => {
  const outcome = join('Ana', 'ana@example.com');
  const { guestId } = outcome.guest;
  assert.deepEqual(blocks.store.inTransaction(() => blocks.guests.removeGuest(guestId)), { kind: 'ok' });
  assert.equal(blocks.guests.getGuest(guestId), null);
  assert.equal(blocks.store.get('SELECT COUNT(*) AS n FROM answer').n, 0);
  assert.deepEqual(blocks.access.resolve(outcome.personalSecret), { kind: 'removed' });
  // The email can join again afterwards.
  assert.equal(join('Ana', 'ana@example.com').kind, 'ok');
});

test('removeGuest is refused once drawn, and unknown guests are not-found', () => {
  const { guest } = join('Ana', 'ana@example.com');
  assert.deepEqual(blocks.store.inTransaction(() => blocks.guests.removeGuest('nobody')), { kind: 'not-found' });
  blocks.store.inTransaction(() => blocks.event.lock());
  const outcome = blocks.store.inTransaction(() => blocks.guests.removeGuest(guest.guestId));
  assert.equal(outcome.kind, 'not-allowed');
  assert.equal(outcome.reason, 'drawn');
  assert.equal(blocks.guests.countGuests(), 1);
});
