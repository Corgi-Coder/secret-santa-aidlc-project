// WF2 Create the event (US1.1, US1.2): S1, POST /events, S2.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, postForm, valueOf, TEST_BASE_URL, currentEventId } from './helpers/index.js';

let app;
beforeEach(async () => {
  app = await startTestApp();
});
afterEach(async () => {
  await app.close();
});

const VALID = { name: 'Office Party 2026', giftExpectations: 'Spend about $25.', takingPart: 'yes' };

test('GET / shows S1 with its labels, hints, choice and button (US1.1)', async () => {
  const response = await fetch(`${app.mainUrl}/`);
  assert.equal(response.status, 200);
  const page = (await response.text()).replaceAll('&#39;', "'");
  assert.match(page, /<h1[^>]*>Create your Secret Santa event<\/h1>/);
  assert.match(page, /<form[^>]*method="post"[^>]*action="\/events"/);
  for (const text of [
    'Event name',
    'Up to 60 characters',
    'Gift expectations (optional)',
    'Up to 2,000 characters',
    'Will you take part in the draw yourself?',
    "Yes, I'll join like a guest",
    "No, I'm only organizing",
    'Create event'
  ]) {
    assert.ok(page.includes(text), `missing ${text}`);
  }
  for (const testId of ['event-name-input', 'gift-expectations-input', 'take-part-yes', 'take-part-no', 'create-event-button']) {
    assert.ok(page.includes(`data-testid="${testId}"`), `missing ${testId}`);
  }
});

test('a valid post creates the event and redirects to the organizer page (BR1.3, BR5.2)', async () => {
  const response = await postForm(`${app.mainUrl}/events`, VALID);
  assert.equal(response.status, 303);
  const location = response.headers.get('location');
  assert.match(location, /^\/o\/[A-Za-z0-9_-]{22}$/);
  const stored = app.store.get('SELECT name, gift_expectations, organizer_takes_part, status FROM event');
  assert.deepEqual({ ...stored }, {
    name: 'Office Party 2026',
    gift_expectations: 'Spend about $25.',
    organizer_takes_part: 1,
    status: 'open'
  });
});

test('S2 shows both full links from the base address with Copy and the keep-private note (US1.2, BR2.4, BR5.4)', async () => {
  const location = (await postForm(`${app.mainUrl}/events`, VALID)).headers.get('location');
  const response = await fetch(`${app.mainUrl}${location}`);
  assert.equal(response.status, 200);
  const page = await response.text();
  assert.match(page, /<h1[^>]*>Office Party 2026 — Organizer<\/h1>/);
  assert.ok(page.includes('Your links'));
  assert.ok(page.includes('Organizer link — keep this private'));
  assert.ok(page.includes('Event link — share with guests'));
  assert.equal(valueOf(page, 'organizer-link-input'), `${TEST_BASE_URL}${location}`);
  assert.equal(valueOf(page, 'event-link-input'), `${TEST_BASE_URL}/e/${currentEventId(app.store)}`);
  assert.ok(page.includes('data-testid="organizer-link-copy"'));
  assert.ok(page.includes('data-testid="event-link-copy"'));
  assert.match(page, /aria-live="polite"/);
  assert.ok(page.includes('data-testid="start-draw-button"'));
  assert.ok(page.includes('Start the draw'));
});

test('invalid fields answer 400 with field messages, a linked summary and typed values kept (BR1.1, BR1.2, BR5.3)', async () => {
  const longText = 'x'.repeat(2001);
  const response = await postForm(`${app.mainUrl}/events`, { name: '   ', giftExpectations: longText });
  assert.equal(response.status, 400);
  const page = await response.text();
  assert.ok(page.includes('data-testid="error-summary"'));
  assert.ok(page.includes('<a href="#field-name">Error: Enter an event name.</a>'));
  assert.ok(page.includes('<a href="#field-giftExpectations">Error: Gift expectations can be up to 2,000 characters.</a>'));
  assert.ok(page.includes('<a href="#field-takingPart">Error: Choose whether you take part.</a>'));
  assert.ok(page.includes(`>${longText}</textarea>`), 'typed expectations kept');
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM event').n, 0);
});

test('an over-long name answers 400 and keeps what was typed, including the choice', async () => {
  const name = 'n'.repeat(61);
  const response = await postForm(`${app.mainUrl}/events`, { ...VALID, name, takingPart: 'no' });
  assert.equal(response.status, 400);
  const page = await response.text();
  assert.ok(page.includes('Error: Event names can be up to 60 characters.'));
  assert.equal(valueOf(page, 'event-name-input'), name);
  assert.match(page, /value="no"[^>]*checked/);
});

// Changed by U2: FR1.3's wording and BR1.1 replace the interim message with
// S8, which shows no form.
test('a second event answers 409 with S8 "An event is already set up" and keeps the first (BR1.3, U2 BR1.1)', async () => {
  await postForm(`${app.mainUrl}/events`, VALID);
  const response = await postForm(`${app.mainUrl}/events`, { ...VALID, name: 'Another party' });
  assert.equal(response.status, 409);
  const page = await response.text();
  assert.match(page, /<h1[^>]*>An event is already set up<\/h1>/);
  assert.ok(!page.includes('<form'), 'S8 offers no form');
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM event').n, 1);
  assert.equal(app.store.get('SELECT name FROM event').name, 'Office Party 2026');
});
