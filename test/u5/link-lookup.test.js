// The JSON lookup GET /o/{s}/guests/{guestId}/link (US6.1; BR1.2, AC6.1.1,
// AC6.1.3, NFR9.1): { name, link } for a joined guest, 404 JSON otherwise.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  startTestApp,
  createEventVia,
  joinAs,
  postForm,
  postDraw,
  lookupUrl,
  getJson,
  guestIds,
  secretOf,
  TEST_BASE_URL
} from './helpers.js';

let app;
let paths;
beforeEach(async () => {
  app = await startTestApp();
  await createEventVia(app);
  paths = {
    ana: await joinAs(app, { name: 'Ana', email: 'ana@example.com' }),
    ben: await joinAs(app, { name: 'Ben', email: 'ben@example.com' }),
    cy: await joinAs(app, { name: 'Cy', email: 'cy@example.com' })
  };
});
afterEach(async () => {
  await app.close();
});

const idOf = (email) => app.store.get('SELECT guest_id FROM guest WHERE email = ?', email).guest_id;
// The link names the public base address; the test opens it on the test server.
const open = (link) => fetch(link.replace(TEST_BASE_URL, app.mainUrl));

test('answers 200 { name, link } with exactly those keys; the link is the guest\'s live personal link (BR1.2, AC6.1.1)', async () => {
  const response = await getJson(lookupUrl(app, idOf('ana@example.com')));
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /^application\/json/);
  const body = await response.json();
  assert.deepEqual(Object.keys(body).sort(), ['link', 'name']);
  assert.deepEqual(body, { name: 'Ana', link: `${TEST_BASE_URL}/p/${secretOf(paths.ana)}` });
});

test('the link opens that guest\'s entry (AC6.1.1)', async () => {
  const { link } = await (await getJson(lookupUrl(app, idOf('ben@example.com')))).json();
  const page = await (await open(link)).text();
  assert.ok(page.includes('value="Ben"'), 'Ben\'s entry');
  assert.ok(page.includes('value="ben@example.com"'));
});

test('after the draw it still answers, and the link opens their match (AC6.1.3)', async () => {
  assert.equal((await postDraw(app)).status, 303);
  const response = await getJson(lookupUrl(app, idOf('cy@example.com')));
  assert.equal(response.status, 200);
  const { name, link } = await response.json();
  assert.equal(name, 'Cy');
  const page = await (await open(link)).text();
  assert.ok(page.includes('You are buying for'), 'the match page');
});

test('an unknown id answers 404 JSON not-found (BR1.2)', async () => {
  const response = await getJson(lookupUrl(app, 'no-such-guest-id-at-all'));
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: 'not-found' });
});

test('a withdrawn guest answers 404 JSON not-found (BR1.2, AC6.1.1)', async () => {
  const anaId = idOf('ana@example.com');
  assert.equal((await postForm(`${app.mainUrl}${paths.ana}/withdraw`, {})).status, 303);
  const response = await getJson(lookupUrl(app, anaId));
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: 'not-found' });
});

test('a withdrawn guest who joined again gets their new link (BR1.2)', async () => {
  await postForm(`${app.mainUrl}${paths.ana}/withdraw`, {});
  const again = await joinAs(app, { name: 'Ana', email: 'ana@example.com' });
  const { link } = await (await getJson(lookupUrl(app, idOf('ana@example.com')))).json();
  assert.equal(link, `${TEST_BASE_URL}${again}`);
  assert.notEqual(secretOf(again), secretOf(paths.ana));
});

test('an id of 65 or more characters answers 404 JSON; 64 is an ordinary miss; an empty id is an unknown address (NFR9.1)', async () => {
  for (const id of ['a'.repeat(65), 'a'.repeat(500)]) {
    const response = await getJson(lookupUrl(app, id));
    assert.equal(response.status, 404, `${id.length} characters`);
    assert.deepEqual(await response.json(), { error: 'not-found' });
  }
  const miss = await getJson(lookupUrl(app, 'a'.repeat(64)));
  assert.equal(miss.status, 404);
  assert.deepEqual(await miss.json(), { error: 'not-found' });
  const empty = await getJson(lookupUrl(app, ''));
  assert.equal(empty.status, 404, 'an empty segment matches no address (S7a)');
});

test('every guest gets their own link (BR1.2)', async () => {
  const links = [];
  for (const guestId of guestIds(app)) {
    links.push((await (await getJson(lookupUrl(app, guestId))).json()).link);
  }
  assert.deepEqual(links, [paths.ana, paths.ben, paths.cy].map((path) => `${TEST_BASE_URL}${path}`));
});
