// WF3 and WF4: the event page and joining (US2.2, US2.4, BR3.x, BR1.5).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  startTestApp,
  postForm,
  valueOf,
  createEventVia,
  seedQuestions,
  currentEventId,
  TEST_BASE_URL
} from './helpers/index.js';

let app;
let eventId;
let questionIds;
let organizerPath;
beforeEach(async () => {
  app = await startTestApp();
  organizerPath = await createEventVia(app, { name: 'Office Party 2026', giftExpectations: 'Spend about $25. No gag gifts.' });
  questionIds = seedQuestions(app.store, [
    { text: 'What are your hobbies?', required: true },
    { text: 'Any allergies?', required: false }
  ]);
  eventId = currentEventId(app.store);
});
afterEach(async () => {
  await app.close();
});

const fieldsFor = (name, email, hobbies = 'Chess') => ({
  name,
  email,
  [`answer-${questionIds[0]}`]: hobbies,
  [`answer-${questionIds[1]}`]: ''
});

test('S3 shows the event, the expectations and the form with questions in order (WF3, NFR2.4)', async () => {
  const response = await fetch(`${app.mainUrl}/e/${eventId}`);
  assert.equal(response.status, 200);
  const page = await response.text();
  assert.match(page, /<h1[^>]*>Office Party 2026<\/h1>/);
  assert.ok(page.includes('Gift expectations: Spend about $25. No gag gifts.'));
  assert.ok(page.includes('Join the Secret Santa'));
  const order = ['Your name', 'Up to 60 characters', 'Your email', 'For example name@example.com', 'What are your hobbies?', 'Any allergies? (optional)']
    .map((text) => page.indexOf(text));
  assert.ok(order.every((index) => index > 0), `missing text: ${order}`);
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  assert.ok(!page.includes('What are your hobbies? (optional)'));
  assert.ok(page.includes('Up to 1,000 characters'));
  assert.ok(page.includes('data-testid="join-button"'));
  assert.ok(!page.includes('/o/') && !page.includes('/p/'), 'S3 carries no secret');
});

test('a valid join redirects to the welcome page, which shows S4 (WF4, US2.4, BR3.4)', async () => {
  const response = await postForm(`${app.mainUrl}/e/${eventId}/join`, fieldsFor(' Ana Alpha ', 'Ana@Example.com'));
  assert.equal(response.status, 303);
  const location = response.headers.get('location');
  assert.match(location, /^\/p\/[A-Za-z0-9_-]{22}\/welcome$/);
  const secretPath = location.replace(/\/welcome$/, '');
  const welcome = await fetch(`${app.mainUrl}${location}`);
  assert.equal(welcome.status, 200);
  const page = (await welcome.text()).replaceAll('&#39;', "'");
  assert.match(page, /<h1[^>]*>You're in, Ana Alpha!<\/h1>/);
  assert.ok(page.includes('Your personal link — save it now'));
  assert.equal(valueOf(page, 'personal-link-input'), `${TEST_BASE_URL}${secretPath}`);
  assert.ok(page.includes('Copy link'));
  assert.ok(page.includes("If you lose it, the organizer can send it again — and could then see who you're buying for."));
  assert.match(page, new RegExp(`<a[^>]*href="${secretPath}"[^>]*>Go to my entry</a>`));
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM guest').n, 1);
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM answer').n, 2);
});

test('invalid input answers 400 with every message, a summary and typed values kept (BR3.1-BR3.3, BR5.3)', async () => {
  const response = await postForm(`${app.mainUrl}/e/${eventId}/join`, {
    name: '',
    email: 'not-an-email',
    [`answer-${questionIds[0]}`]: '  ',
    [`answer-${questionIds[1]}`]: 'y'.repeat(1001)
  });
  assert.equal(response.status, 400);
  const page = await response.text();
  assert.ok(page.includes('data-testid="error-summary"'));
  for (const message of [
    'Error: Enter your name.',
    'Error: Enter an email like name@example.com.',
    'Error: Answer this question.',
    'Error: Answers can be up to 1,000 characters.'
  ]) {
    assert.ok(page.includes(message), `missing ${message}`);
  }
  assert.ok(page.includes(`<a href="#field-answer-${questionIds[0]}">`));
  assert.equal(valueOf(page, 'guest-email-input'), 'not-an-email');
  assert.ok(page.includes(`>${'y'.repeat(1001)}</textarea>`));
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM guest').n, 0);
});

test('a taken email answers 409 with the mockup message and keeps what was typed (BR3.5)', async () => {
  await postForm(`${app.mainUrl}/e/${eventId}/join`, fieldsFor('Ana Alpha', 'ana@example.com'));
  const response = await postForm(`${app.mainUrl}/e/${eventId}/join`, fieldsFor('Ana Again', ' ANA@example.com', 'Running'));
  assert.equal(response.status, 409);
  const page = await response.text();
  assert.ok(page.includes('This email has already joined. Use your personal link, or ask the organizer to send it again.'));
  assert.equal(valueOf(page, 'guest-name-input'), 'Ana Again');
  assert.ok(page.includes('>Running</textarea>'));
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM guest').n, 1);
});

test('two simultaneous posts with the same email store the guest once (AC2.2.5, NFR10.1)', async () => {
  const send = () => postForm(`${app.mainUrl}/e/${eventId}/join`, fieldsFor('Ana Alpha', 'ana@example.com'));
  const statuses = (await Promise.all([send(), send()])).map((response) => response.status).sort();
  assert.deepEqual(statuses, [303, 409]);
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM guest').n, 1);
});

test('10 joins sent at once with different emails give 10 guests (NFR10.1)', async () => {
  const responses = await Promise.all(
    Array.from({ length: 10 }, (_, index) =>
      postForm(`${app.mainUrl}/e/${eventId}/join`, fieldsFor(`Guest ${index}`, `guest${index}@example.com`))
    )
  );
  assert.ok(responses.every((response) => response.status === 303));
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM guest').n, 10);
});

test('after the draw, joining answers 409 with the closed text whatever the input (BR1.5)', async () => {
  await postForm(`${app.mainUrl}/e/${eventId}/join`, fieldsFor('Ana Alpha', 'ana@example.com'));
  await postForm(`${app.mainUrl}/e/${eventId}/join`, fieldsFor('Ben Bravo', 'ben@example.com'));
  await postForm(`${app.mainUrl}/e/${eventId}/join`, fieldsFor('Dee Delta', 'dee@example.com')); // U4 BR1.1: at least 3
  assert.equal((await postForm(`${app.mainUrl}${organizerPath}/draw`, {})).status, 303);
  const closed = 'The draw has started, so joining is closed. Already joined? Open your personal link to see your match.';
  for (const fields of [fieldsFor('Cy Charlie', 'cy@example.com'), { name: '', email: '' }]) {
    const response = await postForm(`${app.mainUrl}/e/${eventId}/join`, fields);
    assert.equal(response.status, 409);
    const page = (await response.text()).replaceAll('&#39;', "'");
    assert.ok(page.includes(closed));
    assert.ok(!page.includes('data-testid="join-form"'));
  }
  const eventPage = await fetch(`${app.mainUrl}/e/${eventId}`);
  assert.equal(eventPage.status, 200);
  const text = (await eventPage.text()).replaceAll('&#39;', "'");
  assert.ok(text.includes(closed));
  assert.ok(!text.includes('data-testid="join-form"'));
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM guest').n, 3);
});
