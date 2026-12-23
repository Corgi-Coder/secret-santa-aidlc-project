// The no-script page GET /o/{s}/link?guest={guestId} (US6.1; BR1.4, BR1.3
// wording): the same text as the dialog, and S2 with the not-in-event text
// for any guest that is not in the event.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  startTestApp,
  createEventVia,
  joinAs,
  postForm,
  linkPageUrl,
  organizerUrl,
  organizerPath,
  valueOf,
  decode,
  TEST_BASE_URL
} from './helpers.js';

const NOT_IN_EVENT = 'That guest is no longer in the event. Reload the page to see who has joined.';

let app;
let chloe;
let chloeId;
beforeEach(async () => {
  app = await startTestApp();
  await createEventVia(app);
  chloe = await joinAs(app, { name: 'Chloe', email: 'chloe@example.com' });
  chloeId = app.store.get('SELECT guest_id FROM guest').guest_id;
});
afterEach(async () => {
  await app.close();
});

const get = (url) => fetch(url, { headers: { 'sec-fetch-site': 'same-origin' } });

test('shows "<name>\'s personal link", the link field, Copy and the warning (BR1.4, BR1.3)', async () => {
  const response = await get(linkPageUrl(app, chloeId));
  assert.equal(response.status, 200);
  const page = decode(await response.text());
  assert.match(page, /<h1[^>]*data-testid="guest-link-heading"[^>]*>Chloe's personal link<\/h1>/);
  assert.equal(valueOf(page, 'guest-link-input'), `${TEST_BASE_URL}${chloe}`);
  assert.match(page, /<input id="guest-link" type="text" readonly/);
  assert.match(page, /data-testid="guest-link-copy">Copy</);
  assert.match(page, /data-testid="guest-link-warning"[^>]*>Send this only to Chloe\. If you open it yourself, you'll see who Chloe is buying for\.</);
});

test('has a "Back to the organizer page" link to S2 (BR1.4)', async () => {
  const page = await (await get(linkPageUrl(app, chloeId))).text();
  assert.match(page, new RegExp(`<a href="${organizerPath(app.store)}" data-testid="back-to-organizer">Back to the organizer page</a>`));
});

async function expectS2WithMessage(url) {
  const response = await get(url);
  assert.equal(response.status, 404, url);
  const page = decode(await response.text());
  assert.match(page, /<h1>Office Party 2026 — Organizer<\/h1>/, 'S2');
  const top = page.indexOf(NOT_IN_EVENT);
  assert.ok(top > 0, 'the not-in-event text');
  assert.ok(top < page.indexOf('id="links-heading"'), 'at the top');
  assert.ok(!page.includes(chloe), 'no personal link');
}

test('an unknown guest answers 404 with S2 and the not-in-event text at the top (BR1.4)', async () => {
  await expectS2WithMessage(linkPageUrl(app, 'no-such-guest'));
});

test('a withdrawn guest answers the same (BR1.4)', async () => {
  assert.equal((await postForm(`${app.mainUrl}${chloe}/withdraw`, {})).status, 303);
  await expectS2WithMessage(linkPageUrl(app, chloeId));
});

test('an empty, repeated, missing or over-long guest answers the same (NFR9.1)', async () => {
  const base = `${organizerUrl(app)}/link`;
  for (const url of [`${base}?guest=`, `${base}?guest=${chloeId}&guest=${chloeId}`, base, `${base}?guest=${'a'.repeat(65)}`, `${base}?other=${chloeId}`]) {
    await expectS2WithMessage(url);
  }
});
