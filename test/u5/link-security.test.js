// Security of both lookups (NFR1.1, NFR2.1, NFR2.2, NFR2.6, NFR3.1, NFR11.1;
// security-design.md Patterns 1, 2, 4, 5, 6).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  startTestApp,
  createEventVia,
  joinAs,
  postDraw,
  rawRequest,
  lookupUrl,
  linkPageUrl,
  getJson,
  organizerUrl,
  organizerPath,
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

const path = (url) => new URL(url).pathname + new URL(url).search;
const s7a = async () => (await rawRequest(app.mainUrl, { path: '/nothing' })).body;

test('the JSON lookup with a personal secret or a wrong secret gets the identical not-found answer (NFR2.1)', async () => {
  const good = await getJson(lookupUrl(app, anaId));
  assert.equal(good.status, 200);
  const answers = [];
  for (const secret of [secretOf(ana), 'wrong-secret-0123456789', 'x']) {
    const response = await getJson(`${app.mainUrl}/o/${secret}/guests/${anaId}/link`);
    answers.push({ status: response.status, body: await response.text() });
  }
  for (const answer of answers) {
    assert.deepEqual(answer, { status: 404, body: '{"error":"not-found"}' });
  }
  const none = await getJson(`${app.mainUrl}/o//guests/${anaId}/link`);
  assert.equal(none.status, 404, 'no secret: an unknown address');
  assert.equal(await none.text(), await s7a());
});

test('the link page with a personal secret, a wrong secret or none gets the identical S7a (NFR2.1)', async () => {
  const reference = await s7a();
  for (const secret of [secretOf(ana), 'wrong-secret-0123456789', '']) {
    const response = await rawRequest(app.mainUrl, { path: `/o/${secret}/link?guest=${anaId}`, headers: { 'sec-fetch-site': 'same-origin' } });
    assert.equal(response.status, 404, secret);
    assert.equal(response.body, reference, secret);
  }
});

test('Sec-Fetch-Site cross-site or same-site gets 404 with no link; same-origin and none get the link (NFR2.2)', async () => {
  const secret = liveSecretOf(app, anaId);
  for (const url of [lookupUrl(app, anaId), linkPageUrl(app, anaId)]) {
    for (const site of ['cross-site', 'same-site']) {
      const response = await rawRequest(app.mainUrl, { path: path(url), headers: { 'sec-fetch-site': site } });
      assert.equal(response.status, 404, `${site} ${url}`);
      assert.ok(!response.body.includes(secret), 'no link in the refusal');
    }
    for (const site of ['same-origin', 'none']) {
      const response = await rawRequest(app.mainUrl, { path: path(url), headers: { 'sec-fetch-site': site } });
      assert.equal(response.status, 200, `${site} ${url}`);
      assert.ok(response.body.includes(secret));
    }
  }
  const crossJson = await rawRequest(app.mainUrl, { path: path(lookupUrl(app, anaId)), headers: { 'sec-fetch-site': 'cross-site' } });
  assert.equal(crossJson.body, '{"error":"not-found"}', 'refused like a wrong secret');
  const crossPage = await rawRequest(app.mainUrl, { path: path(linkPageUrl(app, anaId)), headers: { 'sec-fetch-site': 'cross-site' } });
  assert.equal(crossPage.body, await s7a());
});

test('GET /o/{s} with Sec-Fetch-Site cross-site still opens S2 (the opt-in is only on the lookups)', async () => {
  const response = await rawRequest(app.mainUrl, { path: organizerPath(app.store), headers: { 'sec-fetch-site': 'cross-site' } });
  assert.equal(response.status, 200);
  assert.ok(response.body.includes('Lost a link?'));
});

test('both lookups carry the CSP, nosniff, no-store and no-referrer (NFR2.6)', async () => {
  for (const url of [lookupUrl(app, anaId), linkPageUrl(app, anaId), lookupUrl(app, 'missing')]) {
    const response = await getJson(url);
    assert.equal(response.headers.get('content-security-policy'), CSP, url);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
  }
});

test('a name with HTML shows as text in the picker and the page, and as a JSON string (NFR3.1)', async () => {
  await joinAs(app, { name: XSS, email: 'xss@example.com' });
  const xssId = app.store.get('SELECT guest_id FROM guest WHERE email = ?', 'xss@example.com').guest_id;
  const s2 = await (await fetch(organizerUrl(app))).text();
  assert.ok(!s2.includes('<script>alert'), 'no live markup on S2');
  assert.ok(s2.includes('&lt;b&gt;x&lt;/b&gt;&lt;script&gt;alert(1)&lt;/script&gt; (xss@example.com)'));
  const page = await (await getJson(linkPageUrl(app, xssId))).text();
  assert.ok(!page.includes('<script>alert'), 'no live markup on the link page');
  assert.ok(page.includes('&lt;b&gt;x&lt;/b&gt;&lt;script&gt;alert(1)&lt;/script&gt;&#39;s personal link'));
  const json = await (await getJson(lookupUrl(app, xssId))).json();
  assert.equal(json.name, XSS);
});

async function drawAndCheck(count) {
  const names = ['Ana'];
  for (let index = 1; index < count; index += 1) {
    names.push(`Guest${index}`);
    await joinAs(app, { name: `Guest${index}`, email: `guest${index}@example.com` });
  }
  assert.equal((await postDraw(app)).status, 303);
  assertNoPairings(await (await fetch(organizerUrl(app))).text(), names);
  for (const guestId of guestIds(app)) {
    const json = await (await getJson(lookupUrl(app, guestId))).text();
    assert.deepEqual(Object.keys(JSON.parse(json)).sort(), ['link', 'name']);
    assertNoPairings(json, names);
    // The page's own warning says "… who <name> is buying for." by design
    // (BR1.3); it names one guest only, so it is set aside before the check.
    const page = await (await getJson(linkPageUrl(app, guestId))).text();
    const warning = page.match(/<p[^>]*data-testid="guest-link-warning"[^>]*>[^<]*<\/p>/)[0];
    assert.equal(names.filter((name) => decode(warning).includes(`who ${name} is`)).length, 1, 'the warning names one guest');
    assertNoPairings(page.replace(warning, ''), names);
  }
}

test('after a draw with 3 guests, S2 and every lookup show no pairing (NFR1.1)', async () => {
  await drawAndCheck(3);
});

test('after a draw with 20 guests, S2 and every lookup show no pairing (NFR1.1)', async () => {
  await drawAndCheck(20);
});

test('refusals write nothing to the error log (NFR11.1)', async () => {
  await getJson(lookupUrl(app, 'missing'));
  await getJson(linkPageUrl(app, 'missing'));
  await getJson(`${app.mainUrl}/o/wrong/guests/${anaId}/link`);
  await rawRequest(app.mainUrl, { path: path(lookupUrl(app, anaId)), headers: { 'sec-fetch-site': 'cross-site' } });
  assert.equal(await app.readLog(), '');
});

test('the link page with no guest field names nothing on S2 but the message (BR1.5)', async () => {
  const page = decode(await (await getJson(`${organizerUrl(app)}/link`)).text());
  assert.ok(!page.includes(secretOf(ana)));
});
