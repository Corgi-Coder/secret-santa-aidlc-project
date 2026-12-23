// Security of both draw addresses (security-design.md Patterns 1, 4, 5;
// NFR2.1-NFR2.3, NFR3.1, NFR11.1, NFR11.2).
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  startTestApp,
  createEventVia,
  seedGuests,
  joinAs,
  secretOf,
  organizerPath,
  organizerUrl,
  drawUrl,
  postDraw,
  postForm,
  matchCount,
  rawRequest
} from './helpers.js';

const CSP = "default-src 'self'; script-src 'self'; style-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
const XSS = '<b>x</b><script>alert(1)</script>';
const XSS_ESCAPED = '&lt;b&gt;x&lt;/b&gt;&lt;script&gt;alert(1)&lt;/script&gt;';
const FORM = { 'content-type': 'application/x-www-form-urlencoded' };

let app;
afterEach(async () => {
  await app.close();
});

// An open event with three people, so any draw that got through would draw.
async function readyEvent(options = {}, eventFields = {}) {
  app = await startTestApp(options);
  await createEventVia(app, eventFields);
  const personal = await joinAs(app, { name: 'Ana Alpha', email: 'ana@example.com' });
  seedGuests(app.store, [{ name: 'Ben Bravo' }, { name: 'Cy Charlie' }]);
  return { personalSecret: secretOf(personal) };
}

const status = () => app.store.get('SELECT status FROM event').status;

test('both draw addresses with a personal, a wrong or no secret answer the identical S7a and change nothing (NFR2.1)', async () => {
  const { personalSecret } = await readyEvent();
  const reference = await (await fetch(`${app.mainUrl}/o/unknown`)).text();
  for (const secret of [personalSecret, 'wrong-secret', '']) {
    const path = `/o/${secret}/draw`;
    const shown = await fetch(`${app.mainUrl}${path}`);
    assert.equal(shown.status, 404, `GET ${path}`);
    assert.equal(await shown.text(), reference, `GET ${path}`);
    const posted = await postForm(`${app.mainUrl}${path}`, {});
    assert.equal(posted.status, 404, `POST ${path}`);
    assert.equal(await posted.text(), reference, `POST ${path}`);
  }
  assert.equal(matchCount(app), 0);
  assert.equal(status(), 'open');
});

test('a cross-site draw post answers 404 and writes no match; same-site too (NFR2.2, the U1 gap)', async () => {
  await readyEvent();
  const reference = await (await fetch(`${app.mainUrl}/o/unknown`)).text();
  for (const site of ['cross-site', 'same-site']) {
    const response = await postDraw(app, { 'sec-fetch-site': site });
    assert.equal(response.status, 404, site);
    assert.equal(await response.text(), reference, site);
  }
  assert.equal(matchCount(app), 0);
  assert.equal(status(), 'open');
});

test('a draw post with Sec-Fetch-Site same-origin and Origin null draws; Origin is not read (NFR2.2)', async () => {
  await readyEvent();
  const response = await postDraw(app, { 'sec-fetch-site': 'same-origin', origin: 'https://other.example' });
  assert.equal(response.status, 303);
  assert.equal(matchCount(app), 3);
});

test('a browser-like draw post (same-origin, Origin null) draws (NFR2.2)', async () => {
  await readyEvent();
  assert.equal((await postDraw(app)).status, 303);
  assert.equal(matchCount(app), 3);
});

test('both draw responses carry the CSP, nosniff, no-store and no-referrer (NFR2.3)', async () => {
  await readyEvent();
  const path = `${organizerPath(app.store)}/draw`;
  const responses = [
    ['GET confirmation', await rawRequest(app.mainUrl, { path })],
    ['POST 303', await rawRequest(app.mainUrl, { method: 'POST', path, headers: { ...FORM, 'sec-fetch-site': 'same-origin', origin: 'null' }, body: '' })],
    ['POST 409', await rawRequest(app.mainUrl, { method: 'POST', path, headers: { ...FORM, 'sec-fetch-site': 'same-origin', origin: 'null' }, body: '' })],
    ['GET locked', await rawRequest(app.mainUrl, { path })]
  ];
  assert.deepEqual(responses.map(([, response]) => response.status), [200, 303, 409, 200]);
  for (const [label, response] of responses) {
    assert.equal(response.headers['content-security-policy'], CSP, label);
    assert.equal(response.headers['x-content-type-options'], 'nosniff', label);
    assert.equal(response.headers['cache-control'], 'no-store', label);
    assert.equal(response.headers['referrer-policy'], 'no-referrer', label);
  }
});

test('a draw post over 64 KB is refused and writes no match (NFR2.3, NFR9.1)', async () => {
  await readyEvent();
  const response = await rawRequest(app.mainUrl, {
    method: 'POST',
    path: `${organizerPath(app.store)}/draw`,
    headers: { ...FORM, 'sec-fetch-site': 'same-origin' },
    body: `padding=${'x'.repeat(65 * 1024)}`
  });
  assert.equal(response.status, 400);
  assert.equal(matchCount(app), 0);
});

test('an event named with markup shows as text on S2 with the dialog and on the confirmation page (NFR3.1)', async () => {
  await readyEvent({}, { name: XSS });
  for (const url of [organizerUrl(app), drawUrl(app)]) {
    const page = await (await fetch(url)).text();
    assert.ok(page.includes(XSS_ESCAPED), url);
    assert.ok(!page.includes('<script>alert(1)'), url);
  }
  await postDraw(app);
  const locked = await (await fetch(organizerUrl(app))).text();
  assert.ok(locked.includes(XSS_ESCAPED));
  assert.ok(!locked.includes('<script>alert(1)'));
});

test('refused draws write nothing to the error log (NFR11.1)', async () => {
  app = await startTestApp();
  await createEventVia(app);
  seedGuests(app.store, [{ name: 'Ana' }, { name: 'Ben' }]);
  assert.equal((await postDraw(app)).status, 409, 'too-few');
  seedGuests(app.store, [{ name: 'Cy' }]);
  assert.equal((await postDraw(app, { 'sec-fetch-site': 'cross-site' })).status, 404, 'cross-site');
  assert.equal((await postForm(`${app.mainUrl}/o/wrong/draw`, {})).status, 404, 'wrong secret');
  assert.equal((await postDraw(app)).status, 303);
  assert.equal((await postDraw(app)).status, 409, 'already-drawn');
  assert.equal(await app.readLog(), '');
});

test('a fault while drawing writes exactly one error line with the secret masked, shows the failed page and leaves no match (NFR11.2, NFR7.2)', async () => {
  const fault = { on: false };
  let inserts = 0;
  await readyEvent({
    wrapStore: (store) => ({
      ...store,
      run(sql, ...params) {
        if (fault.on && sql.startsWith('INSERT INTO "match"')) {
          inserts += 1;
          if (inserts === 2) {
            throw new Error('injected fault after the first match');
          }
        }
        return store.run(sql, ...params);
      }
    })
  });
  const secret = organizerPath(app.store).split('/')[2];
  fault.on = true;
  const response = await postDraw(app);
  assert.equal(response.status, 500);
  assert.ok((await response.text()).includes('Something went wrong. Try again.'));
  assert.equal(matchCount(app), 0);
  assert.equal(status(), 'open');
  const lines = (await app.readLog()).split('\n').filter(Boolean);
  assert.equal(lines.length, 1);
  assert.ok(lines[0].includes('\tPOST\t/o/***/draw\tfailed\tError\t'));
  assert.ok(!lines[0].includes(secret));
  assert.ok(!lines[0].includes('Ana'));
  fault.on = false;
  assert.equal((await postDraw(app)).status, 303, 'the organizer can press again');
  assert.equal(matchCount(app), 3);
});
