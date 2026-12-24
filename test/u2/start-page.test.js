// W1 Start page: one event at a time (US1.3, BR1.1, FR1.3).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, postForm, createEventVia } from './helpers.js';

let app;
beforeEach(async () => {
  app = await startTestApp();
});
afterEach(async () => {
  await app.close();
});

const decode = (page) => page.replaceAll('&#39;', "'");
const S8_TITLE = /<h1[^>]*>An event is already set up<\/h1>/;
const S8_TEXT = "Only one event can run at a time. If you're the organizer, open your organizer link.";

test('with no event the start page shows S1 (BR1.1)', async () => {
  const response = await fetch(`${app.mainUrl}/`);
  assert.equal(response.status, 200);
  const page = await response.text();
  assert.match(page, /<h1[^>]*>Create your Secret Santa event<\/h1>/);
  assert.ok(page.includes('data-testid="create-event-form"'));
  assert.doesNotMatch(page, S8_TITLE);
});

test('with an event the start page shows S8 and no form (AC1.3.1, BR1.1)', async () => {
  await createEventVia(app);
  const response = await fetch(`${app.mainUrl}/`);
  assert.equal(response.status, 200);
  const page = decode(await response.text());
  assert.match(page, S8_TITLE);
  assert.ok(page.includes(S8_TEXT));
  assert.ok(page.includes('data-testid="event-exists"'));
  assert.ok(!page.includes('<form'), 'no form');
  assert.ok(!page.includes('Office Party 2026'), 'the event name is not shown to strangers');
});

test('POST /events while an event exists answers 409 with S8 and stores nothing (BR1.1)', async () => {
  await createEventVia(app);
  const response = await postForm(`${app.mainUrl}/events`, { name: 'Another party', takingPart: 'yes' });
  assert.equal(response.status, 409);
  const page = decode(await response.text());
  assert.match(page, S8_TITLE);
  assert.ok(page.includes(S8_TEXT));
  assert.ok(!page.includes('<form'));
  assert.ok(!page.includes('Another party'));
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM event').n, 1);
  assert.equal(app.store.get('SELECT name FROM event').name, 'Office Party 2026');
});
