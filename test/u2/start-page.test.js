// W1 Start page (US1.3, BR1.1, FR1.3). Owner request 2026-12-24: several
// events at once, so the form stays while there is room.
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

test('with no event the start page shows S1 (BR1.1)', async () => {
  const response = await fetch(`${app.mainUrl}/`);
  assert.equal(response.status, 200);
  const page = await response.text();
  assert.match(page, /<h1[^>]*>Create your Secret Santa event<\/h1>/);
  assert.ok(page.includes('data-testid="create-event-form"'));
  assert.doesNotMatch(page, S8_TITLE);
});

test('with an event the start page still shows S1, and no event name (owner request 2026-12-24)', async () => {
  await createEventVia(app);
  const response = await fetch(`${app.mainUrl}/`);
  assert.equal(response.status, 200);
  const page = decode(await response.text());
  assert.ok(page.includes('data-testid="create-event-form"'));
  assert.ok(!page.includes('Office Party 2026'), 'the event name is not shown to strangers');
});

test('POST /events while an event exists creates a second one (owner request 2026-12-24)', async () => {
  await createEventVia(app);
  const response = await postForm(`${app.mainUrl}/events`, { name: 'Another party', takingPart: 'yes' });
  assert.equal(response.status, 303);
  assert.match(response.headers.get('location'), /^\/o\//);
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM event').n, 2);
});
