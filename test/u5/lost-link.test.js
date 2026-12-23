// S2 "Lost a link?" (US6.1; BR1.1, AC6.1.2, AC6.1.3, NFR1.2): the picker
// lists every guest as "name (email)" in picker order, with guest ids as
// values and never a secret, before and after the draw.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  startTestApp,
  createEventVia,
  joinAs,
  postForm,
  postDraw,
  organizerUrl,
  organizerPath,
  guestIds,
  liveSecretOf,
  decode
} from './helpers.js';

let app;
beforeEach(async () => {
  app = await startTestApp();
  await createEventVia(app);
});
afterEach(async () => {
  await app.close();
});

const s2 = async () => decode(await (await fetch(organizerUrl(app))).text());
const section = (page) => page.match(/<section[^>]*data-testid="lost-link-section"[\s\S]*?<\/section>/)?.[0] ?? '';
const options = (page) =>
  [...(page.match(/<select[^>]*id="lost-link-guest"[\s\S]*?<\/select>/)?.[0] ?? '').matchAll(/<option value="([^"]*)">([^<]*)<\/option>/g)].map((match) => ({
    value: match[1],
    text: match[2]
  }));

async function joinThree() {
  await joinAs(app, { name: 'Omar', email: 'omar@example.com' });
  await joinAs(app, { name: 'alex', email: 'zed@example.com' });
  await joinAs(app, { name: 'Alex', email: 'amy@example.com' });
  const organizer = await postForm(`${organizerUrl(app)}/join`, { name: 'Émile', email: 'emile@example.com' });
  assert.equal(organizer.status, 303, 'the organizer joins as a guest');
}

test('with no guests: "No one has joined yet." and no form (BR1.1)', async () => {
  const lost = section(await s2());
  assert.match(lost, /<h2 id="lost-link-heading">Lost a link\?<\/h2>/);
  assert.match(lost, /data-testid="lost-link-empty"[^>]*>No one has joined yet\.</);
  assert.ok(!lost.includes('<form'), 'no picker');
  assert.ok(!lost.includes('<select'));
});

test('with guests: a GET form to /o/{s}/link with a labelled select "Guest" and Show their link (BR1.1, BR1.4, NFR4.1)', async () => {
  await joinThree();
  const lost = section(await s2());
  assert.match(lost, new RegExp(`<form method="get" action="${organizerPath(app.store)}/link"[^>]*data-testid="lost-link-form"`));
  assert.match(lost, /<label for="lost-link-guest">Guest<\/label>/);
  assert.match(lost, /<select id="lost-link-guest" name="guest" data-testid="lost-link-guest">/);
  assert.match(lost, /<button type="submit"[^>]*data-testid="show-link-button">Show their link<\/button>/);
  assert.match(lost, /<p[^>]*role="alert"[^>]*data-testid="guest-link-message"/);
});

test('options read "name (email)" in picker order, guest ids as values, the organizer included (BR1.1, AC6.1.2)', async () => {
  await joinThree();
  const page = await s2();
  const ids = guestIds(app);
  const idOf = (email) => app.store.get('SELECT guest_id FROM guest WHERE email = ?', email).guest_id;
  assert.deepEqual(options(page), [
    { value: idOf('amy@example.com'), text: 'Alex (amy@example.com)' },
    { value: idOf('zed@example.com'), text: 'alex (zed@example.com)' },
    { value: idOf('emile@example.com'), text: 'Émile (emile@example.com)' },
    { value: idOf('omar@example.com'), text: 'Omar (omar@example.com)' }
  ]);
  assert.equal(ids.length, 4);
});

test('after the draw the picker is the same and no match is listed (AC6.1.3, AC4.4.2)', async () => {
  await joinThree();
  const before = options(await s2());
  assert.equal((await postDraw(app)).status, 303);
  const page = await s2();
  assert.deepEqual(options(page), before);
  assert.ok(page.includes('The draw has started. Everything is locked.'));
  assert.ok(!page.includes('buying for'));
});

test('S2 holds no guest\'s personal secret, before or after the draw (BR1.5, NFR1.2)', async () => {
  await joinThree();
  const check = (page) => {
    for (const guestId of guestIds(app)) {
      const secret = liveSecretOf(app, guestId);
      assert.ok(secret, 'each guest has a live secret');
      assert.ok(!page.includes(secret), 'no personal secret on S2');
    }
    assert.ok(!page.includes('/p/'), 'no personal path on S2');
  };
  check(await s2());
  await postDraw(app);
  check(await s2());
});
