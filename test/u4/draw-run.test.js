// W2 step 3 posting the draw (US4.5, US4.4 U4's share; BR1.1, BR3.1, BR3.3;
// AC4.4.1, AC4.4.2, AC4.5.1, NFR1.1, NFR9.1).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, createEventVia, seedGuests, organizerUrl, organizerPath, drawUrl, postDraw, matchCount, assertNoPairings, decode } from './helpers.js';

let app;
beforeEach(async () => {
  app = await startTestApp();
  await createEventVia(app);
});
afterEach(async () => {
  await app.close();
});

const names = (count) => Array.from({ length: count }, (_, index) => `Guest ${String.fromCharCode(65 + index)}${index}`);
const addGuests = (list) => seedGuests(app.store, list.map((name) => ({ name })));
const matchRows = () => app.store.all('SELECT * FROM "match" ORDER BY giver_guest_id').map((row) => ({ ...row }));
const text = async (url) => decode(await (await fetch(url)).text());

test('a draw with 3 people answers 303 to S2, which says it has started and has no button (AC4.4.2, BR3.3)', async () => {
  addGuests(names(3));
  const response = await postDraw(app);
  assert.equal(response.status, 303);
  assert.equal(response.headers.get('location'), organizerPath(app.store));
  assert.equal(matchCount(app), 3);
  const page = await text(organizerUrl(app));
  assert.match(page, /role="status" data-testid="draw-status">The draw has started\. Everything is locked\.</);
  assert.ok(!page.includes('data-testid="start-draw-button"'));
  assert.ok(!page.includes('data-testid="start-draw-dialog"'));
});

test('a second draw answers 409 with the locked S2 and the matches unchanged (AC4.4.1, AC4.5.1, BR3.1)', async () => {
  addGuests(names(3));
  await postDraw(app);
  const before = matchRows();
  const response = await postDraw(app);
  assert.equal(response.status, 409);
  const page = decode(await response.text());
  assert.match(page, /data-testid="draw-status">The draw has started\. Everything is locked\.</);
  assert.ok(!page.includes('data-testid="start-draw-button"'));
  assert.deepEqual(matchRows(), before);
});

test('a draw with 2 people answers 409 with the too-few text in the bar only and writes no match (BR1.1, AC4.1.1)', async () => {
  addGuests(names(2));
  const response = await postDraw(app);
  assert.equal(response.status, 409);
  const page = decode(await response.text());
  assert.ok(!page.includes('data-testid="draw-message"'), 'no second copy at the top: the bar says it (owner, 2026-12-23)');
  assert.match(page, /data-testid="draw-status">At least 3 people must join first</);
  assert.equal(matchCount(app), 0);
  assert.equal(app.store.get('SELECT status FROM event').status, 'open');
});

test('a draw post with extra fields behaves as an empty one (NFR9.1)', async () => {
  addGuests(names(3));
  const response = await postDraw(app, {}, { foo: 'bar', secret: 'x', status: 'open' });
  assert.equal(response.status, 303);
  assert.equal(matchCount(app), 3);
  assert.equal(app.store.get('SELECT status FROM event').status, 'drawn');
});

test('after the draw, S2 and the confirmation address show no pairing for 3 people (NFR1.1, AC4.4.2)', async () => {
  const list = names(3);
  addGuests(list);
  await postDraw(app);
  assertNoPairings(await text(organizerUrl(app)), list);
  assertNoPairings(await text(drawUrl(app)), list);
});

test('after the draw, S2 shows no pairing for 20 people (NFR1.1)', async () => {
  const list = names(20);
  addGuests(list);
  assert.equal((await postDraw(app)).status, 303);
  assert.equal(matchCount(app), 20);
  const page = await text(organizerUrl(app));
  for (const name of list) {
    assert.ok(page.includes(name), `${name} is listed under Who has joined`);
  }
  assertNoPairings(page, list);
});
