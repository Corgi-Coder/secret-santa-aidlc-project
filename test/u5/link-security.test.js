// Security of the link list (NFR1.1, NFR2.1, NFR2.2, NFR2.6, NFR3.1,
// NFR11.1; security-design.md Patterns 1, 2, 4, 5, 6). Revision 2: the links
// are on S2 only, behind the organizer secret; the two lookup addresses are
// unknown addresses now (BR1.2).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  startTestApp,
  createEventVia,
  joinAs,
  postForm,
  postDraw,
  rawRequest,
  getJson,
  organizerUrl,
  organizerPath,
  organizerHtml,
  guestIds,
  liveSecretOf,
  secretOf,
  assertNoPairings,
  decode
} from './helpers.js';

const CSP = "default-src 'self'; script-src 'self'; style-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
const XSS = '<b>x</b><script>alert(1)</script>';

let app;
let ana;
let anaId;
beforeEach(async () => {
  app = await startTestApp();
  await createEventVia(app);
  ana = await joinAs(app, { name: 'Ana', email: 'ana@example.com' });
  anaId = guestIds(app)[0];
});
afterEach(async () => {
  await app.close();
});

const s7a = async () => (await rawRequest(app.mainUrl, { path: '/nothing' })).body;

test('S2 with a personal, a removed or a wrong secret gets the identical S7a with no link in it (NFR2.1)', async () => {
  const ben = await joinAs(app, { name: 'Ben', email: 'ben@example.com' });
  assert.equal((await postForm(`${app.mainUrl}${ben}/withdraw`, {})).status, 303);
  const reference = await s7a();
  for (const secret of [secretOf(ana), secretOf(ben), 'wrong-secret-0123456789']) {
    const response = await rawRequest(app.mainUrl, { path: `/o/${secret}`, headers: { 'sec-fetch-site': 'same-origin' } });
    assert.equal(response.status, 404, secret);
    assert.equal(response.body, reference, secret);
    assert.ok(!response.body.includes('/p/'), 'no link');
  }
});

test('the removed lookup addresses answer S7a even with the organizer secret (BR1.2)', async () => {
  const reference = await s7a();
  const base = organizerPath(app.store);
  for (const path of [`${base}/guests/${anaId}/link`, `${base}/link?guest=${anaId}`, `${base}/link`]) {
    for (const site of ['same-origin', 'none']) {
      const response = await rawRequest(app.mainUrl, { path, headers: { 'sec-fetch-site': site, accept: 'application/json' } });
      assert.equal(response.status, 404, path);
      assert.equal(response.body, reference, `${path} is S7a`);
      assert.ok(!response.body.includes(secretOf(ana)));
    }
  }
});

test('GET /o/{s} with Sec-Fetch-Site cross-site still opens S2 (BR1.2, as built)', async () => {
  const response = await rawRequest(app.mainUrl, { path: organizerPath(app.store), headers: { 'sec-fetch-site': 'cross-site' } });
  assert.equal(response.status, 200);
  assert.ok(response.body.includes('Lost a link?'));
  assert.ok(response.body.includes(`/p/${secretOf(ana)}`));
});

test('S2 carries the CSP, nosniff, no-store and no-referrer (NFR2.6)', async () => {
  const { headers } = await organizerHtml(app);
  assert.equal(headers.get('content-security-policy'), CSP);
  assert.equal(headers.get('x-content-type-options'), 'nosniff');
  assert.equal(headers.get('cache-control'), 'no-store');
  assert.equal(headers.get('referrer-policy'), 'no-referrer');
});

test('a name with HTML and an email with & show as text in the list (NFR3.1)', async () => {
  await joinAs(app, { name: XSS, email: 'tom&jerry@example.com' });
  const { text } = await organizerHtml(app);
  assert.ok(!text.includes('<script>alert'), 'no live markup on S2');
  assert.ok(!text.includes('<b>x'), 'no live markup on S2');
  assert.ok(text.includes('&lt;b&gt;x&lt;/b&gt;&lt;script&gt;alert(1)&lt;/script&gt; (tom&amp;jerry@example.com)'), 'the row text');
  assert.ok(text.includes('&lt;b&gt;x&lt;/b&gt;&lt;script&gt;alert(1)&lt;/script&gt;&#39;s personal link'), 'the label');
});

async function drawAndCheck(count) {
  const names = ['Ana'];
  for (let index = 1; index < count; index += 1) {
    names.push(`Guest${index}`);
    await joinAs(app, { name: `Guest${index}`, email: `guest${index}@example.com` });
  }
  assert.equal((await postDraw(app)).status, 303);
  const page = (await organizerHtml(app)).text;
  assertNoPairings(page, names);
  for (const name of names) {
    assert.ok(!new RegExp(`${name}[^<]*(→|->)|(→|->)[^<]*${name}\\b`).test(decode(page)), `no arrow next to ${name}`);
  }
  // S2 never reads the matches table: with it emptied the page is the same,
  // apart from the draw bar.
  const withoutBar = (html) => html.replace(/<section class="draw-bar"[\s\S]*?<\/section>/, '');
  app.store.run('DELETE FROM "match"');
  assert.equal(withoutBar((await organizerHtml(app)).text), withoutBar(page));
}

test('after a draw with 3 guests, S2 shows no pairing and does not depend on the matches (NFR1.1)', async () => {
  await drawAndCheck(3);
});

test('after a draw with 20 guests, S2 shows no pairing and does not depend on the matches (NFR1.1)', async () => {
  await drawAndCheck(20);
});

test('refusals and 20 successful S2 reads write nothing to the error log (NFR11.1)', async () => {
  const base = organizerPath(app.store);
  await getJson(`${app.mainUrl}${base}/guests/${anaId}/link`);
  await getJson(`${app.mainUrl}${base}/link?guest=${anaId}`);
  await getJson(`${app.mainUrl}/o/${secretOf(ana)}`);
  await getJson(`${app.mainUrl}/o/wrong`);
  for (let index = 0; index < 20; index += 1) {
    assert.equal((await organizerHtml(app)).status, 200);
  }
  assert.equal(await app.readLog(), '');
  assert.ok(liveSecretOf(app, anaId), 'Ana is still in');
  assert.equal((await fetch(organizerUrl(app))).status, 200);
});
