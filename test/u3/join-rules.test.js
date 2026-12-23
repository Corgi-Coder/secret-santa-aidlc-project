// W2 Join (US2.3, US2.5, US2.6; BR1.2-BR1.4): duplicate email, the 20-person
// limit in both join modes, and joining after the draw (AC2.3.1, AC2.3.2,
// AC2.5.1, AC2.5.2, AC2.6.1, AC4.4.1).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, createEventVia, currentEventId, seedGuests, seedQuestions, joinAs, postForm, valueOf, saveJson, decode } from './helpers.js';

const DUPLICATE = 'This email has already joined. Use your personal link, or ask the organizer to send it again.';
const FULL = 'This event is full (20 people).';

let app;
let eventId;
let organizerPath;
let questionId;
beforeEach(async () => {
  app = await startTestApp();
  organizerPath = await createEventVia(app, { name: 'Office Party 2026' });
  eventId = currentEventId(app.store);
  [questionId] = seedQuestions(app.store, [{ text: 'Hobbies?', required: true }]);
});
afterEach(async () => {
  await app.close();
});

const count = () => app.store.get('SELECT COUNT(*) AS n FROM guest').n;
const join = (fields) => postForm(`${app.mainUrl}/e/${eventId}/join`, fields);
const fill = (count) => seedGuests(app.store, Array.from({ length: count }, (_, index) => ({ name: `Guest ${index}` })));

test('a duplicate email in another case and with spaces is refused 409 with the message, every typed value kept (AC2.3.1, AC2.3.2, BR1.2)', async () => {
  await joinAs(app, { name: 'Sally', email: 'sally@example.com', answers: { [questionId]: 'Chess' } });
  const response = await join({ name: 'Sally Two', email: ' Sally@Example.COM ', [`answer-${questionId}`]: 'Golf & <tennis>' });
  assert.equal(response.status, 409);
  const html = await response.text();
  const page = decode(html);
  assert.ok(page.includes(DUPLICATE));
  assert.ok(page.includes('data-testid="error-summary"'), 'the summary at the top');
  assert.equal(valueOf(html, 'guest-name-input'), 'Sally Two');
  assert.equal(valueOf(html, 'guest-email-input'), ' Sally@Example.COM ');
  assert.ok(html.includes('Golf &amp; &lt;tennis&gt;</textarea>'), 'the answer kept as text');
  assert.equal(count(), 1);
});

test('with 19 joined a join is added; with 20 it answers 409 with the full page and adds no one (AC2.5.1, AC2.5.2, BR1.3)', async () => {
  fill(19);
  const twentieth = await join({ name: 'Twenty', email: 'twenty@example.com', [`answer-${questionId}`]: 'x' });
  assert.equal(twentieth.status, 303);
  assert.equal(count(), 20);
  const late = await join({ name: 'Late', email: 'late@example.com', [`answer-${questionId}`]: 'x' });
  assert.equal(late.status, 409);
  const page = decode(await late.text());
  assert.match(page, /data-testid="event-full"[^>]*>This event is full \(20 people\)\.</);
  assert.ok(!page.includes('data-testid="join-form"'));
  assert.equal(count(), 20);
});

test('the organizer-mode join when full shows the message at the top of its page and adds no one (BR1.3)', async () => {
  await saveJson(`${app.mainUrl}${organizerPath}/take-part`, 'PUT', { takingPart: true });
  fill(20);
  const page = decode(await (await fetch(`${app.mainUrl}${organizerPath}/join`)).text());
  assert.ok(page.includes(FULL), 'the GET says it is full too');
  const response = await postForm(`${app.mainUrl}${organizerPath}/join`, { name: 'Olga', email: 'olga@example.com', [`answer-${questionId}`]: 'x' });
  assert.equal(response.status, 409);
  const refused = decode(await response.text());
  assert.ok(refused.includes(FULL));
  assert.ok(refused.indexOf(FULL) < refused.indexOf('</main>'));
  assert.ok(!refused.includes('data-testid="join-form"'), 'shown as a page message, not under a field');
  assert.equal(count(), 20);
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM guest WHERE is_organizer = 1').n, 0);
});

test('a join after the draw is refused 409 with the closed page, in both modes (AC2.6.1, AC4.4.1, BR1.4)', async () => {
  await joinAs(app, { name: 'Amy', email: 'amy@example.com', answers: { [questionId]: 'x' } });
  await joinAs(app, { name: 'Bob', email: 'bob@example.com', answers: { [questionId]: 'y' } });
  await joinAs(app, { name: 'Dot', email: 'dot@example.com', answers: { [questionId]: 'w' } }); // U4 BR1.1: at least 3
  await postForm(`${app.mainUrl}${organizerPath}/draw`, {});
  const response = await join({ name: 'Cat', email: 'cat@example.com', [`answer-${questionId}`]: 'z' });
  assert.equal(response.status, 409);
  assert.ok(decode(await response.text()).includes('The draw has started, so joining is closed.'));
  const organizerJoin = await postForm(`${app.mainUrl}${organizerPath}/join`, { name: 'Olga', email: 'olga@example.com' });
  assert.equal(organizerJoin.status, 409);
  assert.equal(count(), 3);
});
