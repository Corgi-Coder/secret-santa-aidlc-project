// WF6 Start the draw (US4.3, BR4.3, BR5.8, NFR1.2).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, postForm, createEventVia, currentEventId, joinVia } from './helpers/index.js';

let app;
let eventId;
let organizerPath;
beforeEach(async () => {
  app = await startTestApp();
  organizerPath = await createEventVia(app);
  eventId = currentEventId(app.store);
});
afterEach(async () => {
  await app.close();
});

const join = (name) =>
  joinVia(app, eventId, { name, email: `${name.split(' ')[0].toLowerCase()}@example.com` });

// U4 BR1.1 raised the minimum from 2 to 3: the draws below have a third
// guest, and the too-few case now has 2 guests and the mockup's text.
test('with 3 guests the draw redirects to S2, which says it has started and lists no matches (BR4.3, BR5.8)', async () => {
  await join('Ana Alpha');
  await join('Ben Bravo');
  await join('Cy Charlie');
  const response = await postForm(`${app.mainUrl}${organizerPath}/draw`, {});
  assert.equal(response.status, 303);
  assert.equal(response.headers.get('location'), organizerPath);
  const page = await (await fetch(`${app.mainUrl}${organizerPath}`)).text();
  assert.ok(page.includes('The draw has started.'));
  assert.ok(!page.includes('data-testid="start-draw-button"'));
  // U2 FR2.3/BR3.1: S2 now lists who has joined (names only), so only pairings are checked here.
  // U5 revision 2 (Q5): the fixed warning above "Lost a link?" says "… who
  // they're buying for." and names no one, so it is set aside first.
  const outsideWarning = page.replace(/<p class="lost-link-warning" data-testid="lost-link-warning">[^<]*<\/p>/, '');
  assert.ok(!outsideWarning.includes('buying for') && !page.includes('data-testid="match'), 'no pairings on S2');
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM "match"').n, 3);
  assert.equal(app.store.get('SELECT status FROM event').status, 'drawn');
});

test('a second draw answers 409 and changes nothing (BR1.4)', async () => {
  await join('Ana Alpha');
  await join('Ben Bravo');
  await join('Cy Charlie');
  await postForm(`${app.mainUrl}${organizerPath}/draw`, {});
  const before = app.store.all('SELECT * FROM "match" ORDER BY giver_guest_id').map((row) => ({ ...row }));
  const response = await postForm(`${app.mainUrl}${organizerPath}/draw`, {});
  assert.equal(response.status, 409);
  assert.ok((await response.text()).includes('The draw has started.'));
  assert.deepEqual(app.store.all('SELECT * FROM "match" ORDER BY giver_guest_id').map((row) => ({ ...row })), before);
});

test('fewer than 3 guests answers 409 and the event stays open', async () => {
  await join('Ana Alpha');
  await join('Ben Bravo');
  const response = await postForm(`${app.mainUrl}${organizerPath}/draw`, {});
  assert.equal(response.status, 409);
  const page = await response.text();
  assert.ok(page.includes('At least 3 people must join first'));
  assert.ok(!page.includes('At least 3 people must join first.'), 'no full stop, as in the mockup');
  assert.ok(page.includes('data-testid="start-draw-button"'));
  assert.equal(app.store.get('SELECT status FROM event').status, 'open');
});

test('the draw opens only with the organizer secret (BR2.2)', async () => {
  const welcome = await join('Ana Alpha');
  await join('Ben Bravo');
  const personal = welcome.replace(/\/welcome$/, '').replace('/p/', '/o/');
  assert.equal((await postForm(`${app.mainUrl}${personal}/draw`, {})).status, 404);
  assert.equal((await postForm(`${app.mainUrl}/o/unknown/draw`, {})).status, 404);
  assert.equal(app.store.get('SELECT status FROM event').status, 'open');
});
