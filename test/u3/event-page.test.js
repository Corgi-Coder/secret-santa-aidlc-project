// W1 The event page (US2.1, US2.5, US2.6; BR1.1, BR1.3, BR1.4): the joined
// count with no names, the full state and the closed state (AC2.1.1,
// AC2.5.1, AC2.6.1, NFR1.1).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, createEventVia, currentEventId, seedGuests, seedQuestions, joinAs, postForm, decode } from './helpers.js';

let app;
let eventId;
let organizerPath;
let questionId;
beforeEach(async () => {
  app = await startTestApp();
  organizerPath = await createEventVia(app, { name: 'Office Party 2026', giftExpectations: 'Spend about $25.' });
  eventId = currentEventId(app.store);
  [questionId] = seedQuestions(app.store, [{ text: 'Hobbies?', required: false }]);
});
afterEach(async () => {
  await app.close();
});

const eventPage = async () => {
  const response = await fetch(`${app.mainUrl}/e/${eventId}`);
  assert.equal(response.status, 200);
  return decode(await response.text());
};
const countLine = (page) => page.match(/data-testid="joined-count"[^>]*>([^<]*)</)?.[1];
const hasForm = (page) => page.includes('data-testid="join-form"');

test('nobody joined: "No one has joined yet." above the join form (BR1.1, Q3)', async () => {
  const page = await eventPage();
  assert.equal(countLine(page), 'No one has joined yet.');
  assert.ok(page.includes('Gift expectations: Spend about $25.'));
  assert.ok(hasForm(page));
  assert.ok(page.indexOf('data-testid="joined-count"') < page.indexOf('data-testid="join-form"'));
});

test('one person: "1 person has joined so far." and no name, email or answer (AC2.1.1, NFR1.1)', async () => {
  await joinAs(app, { name: 'Zed Zebra-91f2', email: 'zed-91f2@example.com', answers: { [questionId]: 'hobby-91f2' } });
  const page = await eventPage();
  assert.equal(countLine(page), '1 person has joined so far.');
  for (const text of ['Zed', '91f2']) {
    assert.ok(!page.includes(text), `S3 shows ${text}`);
  }
});

test('six people: "6 people have joined so far." and none of their details (AC2.1.1, NFR1.1)', async () => {
  for (let index = 0; index < 6; index += 1) {
    await joinAs(app, { name: `Name-${index}-c7`, email: `mail-${index}-c7@example.com`, answers: { [questionId]: `answer-${index}-c7` } });
  }
  const page = await eventPage();
  assert.equal(countLine(page), '6 people have joined so far.');
  assert.ok(!page.includes('-c7'), 'no name, email or answer');
  assert.ok(hasForm(page));
});

test('20 joined: "This event is full (20 people)." replaces the form (AC2.5.1, BR1.3)', async () => {
  seedGuests(app.store, Array.from({ length: 20 }, (_, index) => ({ name: `Full-${index}-d4` })));
  const page = await eventPage();
  assert.match(page, /data-testid="event-full"[^>]*>This event is full \(20 people\)\.</);
  assert.ok(!hasForm(page), 'no join form');
  assert.ok(!page.includes('Join the Secret Santa'));
  assert.ok(!page.includes('-d4'), 'no names');
});

test('after the draw: the closed message and no form, with no names (AC2.6.1, BR1.4, NFR1.1)', async () => {
  await joinAs(app, { name: 'Amy-e5', email: 'amy-e5@example.com' });
  await joinAs(app, { name: 'Bob-e5', email: 'bob-e5@example.com' });
  await joinAs(app, { name: 'Cat-e5', email: 'cat-e5@example.com' }); // U4 BR1.1: at least 3
  assert.equal((await postForm(`${app.mainUrl}${organizerPath}/draw`, {})).status, 303);
  const page = await eventPage();
  assert.match(page, /data-testid="join-closed"[^>]*>The draw has started, so joining is closed\. Already joined\? Open your personal link to see your match\.</);
  assert.ok(!hasForm(page));
  assert.ok(!page.includes('-e5'));
});
