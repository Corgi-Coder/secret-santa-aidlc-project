// Security over real HTTP: headers, escaping, body limit, cross-site posts,
// static map, Host allow list, host-only listener (NFR2, NFR3, NFR8, NFR9,
// security-design.md, infrastructure-specification.md).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  startTestApp,
  postForm,
  createEventVia,
  currentEventId,
  joinVia,
  seedQuestions,
  rawRequest,
  TEST_BASE_URL
} from './helpers/index.js';

const CSP = "default-src 'self'; script-src 'self'; style-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
const XSS = '<b>x</b><script>alert(1)</script>"\'&';

let app;
beforeEach(async () => {
  app = await startTestApp();
});
afterEach(async () => {
  await app.close();
});

const FORM = { 'content-type': 'application/x-www-form-urlencoded' };

async function setUp() {
  const organizerPath = await createEventVia(app);
  const eventId = currentEventId(app.store);
  const welcomePath = await joinVia(app, eventId, { name: 'Ana Alpha', email: 'ana@example.com' });
  return { organizerPath, eventId, welcomePath, personalPath: welcomePath.replace(/\/welcome$/, '') };
}

test('every response carries the CSP and nosniff; HTML pages are no-store; secret pages are no-referrer (NFR2.3, NFR3.2)', async () => {
  const { organizerPath, eventId, welcomePath, personalPath } = await setUp();
  const requests = [
    { path: '/', html: true },
    { path: `/e/${eventId}`, html: true },
    { path: organizerPath, html: true, secret: true },
    { path: personalPath, html: true, secret: true },
    { path: welcomePath, html: true, secret: true },
    { path: '/o/unknown', html: true, secret: true },
    { path: '/p/unknown', html: true, secret: true },
    { path: '/nothing', html: true },
    { path: `${organizerPath}/draw`, method: 'POST', headers: FORM, body: '', secret: true },
    { path: '/site.css' },
    { path: '/site.js' }
  ];
  for (const request of requests) {
    const response = await rawRequest(app.mainUrl, request);
    const label = `${request.method ?? 'GET'} ${request.path}`;
    assert.equal(response.headers['content-security-policy'], CSP, label);
    assert.equal(response.headers['x-content-type-options'], 'nosniff', label);
    if (request.html) {
      assert.equal(response.headers['cache-control'], 'no-store', label);
      assert.equal(response.headers['content-type'], 'text/html; charset=utf-8', label);
      assert.ok(!/<script>|<style>|style="| on[a-z]+="/.test(response.body), `inline script or style in ${label}`);
    }
    if (request.secret) {
      assert.equal(response.headers['referrer-policy'], 'no-referrer', label);
      assert.equal(response.headers['cache-control'], 'no-store', label);
    }
  }
});

test('redirects that carry a secret send no-referrer and no-store (BR2.5)', async () => {
  const response = await postForm(`${app.mainUrl}/events`, { name: 'P', takingPart: 'no' });
  assert.equal(response.status, 303);
  assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
  assert.equal(response.headers.get('cache-control'), 'no-store');
});

test('pages reference only the app\'s own files (NFR8.1, NFR6.3)', async () => {
  await setUp();
  const page = await (await fetch(`${app.mainUrl}/`)).text();
  assert.ok(page.includes('<link rel="stylesheet" href="/site.css">'));
  assert.ok(page.includes('<script src="/site.js" type="module"></script>'));
  assert.ok(!/(src|href)="(https?:)?\/\//.test(page));
});

test('typed markup, quotes and & come back as text on every page that shows them (BR5.1, NFR3.1)', async () => {
  const organizerPath = await createEventVia(app, { name: XSS, giftExpectations: XSS });
  const eventId = currentEventId(app.store);
  const [questionId] = seedQuestions(app.store, [{ text: 'Hobbies?', required: true }]);
  const welcomePath = await joinVia(app, eventId, { name: XSS, email: 'ana@example.com', [`answer-${questionId}`]: XSS });
  await joinVia(app, eventId, { name: 'Ben Bravo', email: 'ben@example.com', [`answer-${questionId}`]: XSS });
  const personalPath = welcomePath.replace(/\/welcome$/, '');
  const escaped = '&lt;b&gt;x&lt;/b&gt;&lt;script&gt;alert(1)&lt;/script&gt;&quot;&#39;&amp;';
  const pages = [organizerPath, `/e/${eventId}`, welcomePath, personalPath];
  for (const path of pages) {
    const page = await (await fetch(`${app.mainUrl}${path}`)).text();
    assert.ok(page.includes(escaped), `not escaped on ${path}`);
    assert.ok(!page.includes('<script>alert(1)'), `raw script on ${path}`);
  }
  await postForm(`${app.mainUrl}${organizerPath}/draw`, {});
  const benPage = await (await fetch(`${app.mainUrl}${personalPath}`)).text();
  assert.ok(benPage.includes(escaped));
  assert.ok(!benPage.includes('<script>alert(1)'));
  // Invalid re-shown forms escape typed values too.
  const invalid = await postForm(`${app.mainUrl}/events`, { name: XSS.repeat(3), giftExpectations: XSS });
  const invalidPage = await invalid.text();
  assert.ok(!invalidPage.includes('<script>alert(1)'));
});

test('a body over 64 KB is refused as invalid and nothing is stored (NFR9.2)', async () => {
  const { eventId } = await setUp();
  const big = `name=Cy&email=cy%40example.com&padding=${'x'.repeat(64 * 1024)}`;
  const response = await rawRequest(app.mainUrl, { method: 'POST', path: `/e/${eventId}/join`, headers: FORM, body: big });
  assert.equal(response.status, 400);
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM guest').n, 1);
  // Just under the limit, unknown fields are ignored and the join works.
  const fits = `name=Cy&email=cy%40example.com&padding=${'x'.repeat(60 * 1024)}`;
  const ok = await rawRequest(app.mainUrl, { method: 'POST', path: `/e/${eventId}/join`, headers: FORM, body: fits });
  assert.equal(ok.status, 303);
});

test('cross-site posts without a secret are refused; same-site, unmarked and /o/ posts are accepted (security-design.md)', async () => {
  const body = 'name=Party&takingPart=no';
  const crossSite = await rawRequest(app.mainUrl, { method: 'POST', path: '/events', headers: { ...FORM, 'sec-fetch-site': 'cross-site' }, body });
  assert.equal(crossSite.status, 404);
  const foreignOrigin = await rawRequest(app.mainUrl, { method: 'POST', path: '/events', headers: { ...FORM, origin: 'https://evil.example' }, body });
  assert.equal(foreignOrigin.status, 404);
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM event').n, 0);

  const sameOrigin = await rawRequest(app.mainUrl, {
    method: 'POST',
    path: '/events',
    headers: { ...FORM, 'sec-fetch-site': 'same-origin', origin: TEST_BASE_URL },
    body
  });
  assert.equal(sameOrigin.status, 303);
  const organizerPath = sameOrigin.headers.location;
  const eventId = currentEventId(app.store);

  const localOrigin = await rawRequest(app.mainUrl, {
    method: 'POST',
    path: `/e/${eventId}/join`,
    headers: { ...FORM, origin: app.mainUrl },
    body: 'name=Ana&email=ana%40example.com'
  });
  assert.equal(localOrigin.status, 303);
  const nullOrigin = await rawRequest(app.mainUrl, {
    method: 'POST',
    path: `/e/${eventId}/join`,
    headers: { ...FORM, origin: 'null' },
    body: 'name=Ben&email=ben%40example.com'
  });
  assert.equal(nullOrigin.status, 303);
  const crossJoin = await rawRequest(app.mainUrl, {
    method: 'POST',
    path: `/e/${eventId}/join`,
    headers: { ...FORM, 'sec-fetch-site': 'same-site' },
    body: 'name=Cy&email=cy%40example.com'
  });
  assert.equal(crossJoin.status, 404);
  // U4 BR1.1: the draw below needs a third guest.
  await joinVia(app, eventId, { name: 'Dee', email: 'dee@example.com' });

  // A no-referrer page's own form posts with Origin: null; the secret in the
  // address is the protection there. (U1 has no /p/ post; /o/ draw is used.)
  const drawPost = await rawRequest(app.mainUrl, {
    method: 'POST',
    path: `${organizerPath}/draw`,
    headers: { ...FORM, origin: 'null', 'sec-fetch-site': 'same-origin' },
    body: ''
  });
  assert.equal(drawPost.status, 303);
});

test('only /site.css and /site.js are served from disk; other paths are S7a (security-design.md)', async () => {
  const css = await rawRequest(app.mainUrl, { path: '/site.css' });
  assert.equal(css.status, 200);
  assert.equal(css.headers['content-type'], 'text/css; charset=utf-8');
  assert.equal(css.headers['cache-control'], 'max-age=300');
  assert.ok(css.body.length < 50 * 1024);
  const js = await rawRequest(app.mainUrl, { path: '/site.js' });
  assert.equal(js.status, 200);
  assert.equal(js.headers['content-type'], 'text/javascript; charset=utf-8');
  assert.ok(js.body.length < 50 * 1024);
  for (const path of ['/../site.css', '/public/site.css', '/site.css/', '/%2e%2e/site.css', '/../package.json', '/src/server.js', '/site.js?x=/../../package.json/']) {
    const response = await rawRequest(app.mainUrl, { path });
    if (path.startsWith('/site.js?')) {
      assert.equal(response.status, 200, path); // the query string is ignored
      continue;
    }
    assert.equal(response.status, 404, path);
    assert.ok(response.body.includes('find that link'), path);
  }
});

test('the main port refuses a Host that is not on the allow list (ADR-004)', async () => {
  const port = new URL(app.mainUrl).port;
  const refused = await rawRequest(app.mainUrl, { path: '/', headers: { host: 'evil.example' } });
  assert.equal(refused.status, 404);
  assert.ok(refused.body.includes('find that link'));
  for (const host of ['santa.example.test', `127.0.0.1:${port}`, `localhost:${port}`, 'SANTA.example.test']) {
    assert.equal((await rawRequest(app.mainUrl, { path: '/', headers: { host } })).status, 200, host);
  }
});

// U5 changed this requirement (BR2.2-BR2.4): from the hosting computer, GET
// /organizer now opens the short page and /site.css and /site.js are served
// (test/u5/host-page.test.js). Every other case here stays S7a.
test('the host-only listener answers S7a to every address except U5\'s /organizer and the style and script files, with its headers (ADR-004)', async () => {
  const reference = await rawRequest(app.mainUrl, { path: '/nothing' });
  const port = new URL(app.hostUrl).port;
  const cases = [
    { path: '/' },
    { path: '/organizer', headers: { host: `localhost:${Number(port) + 1}` } },
    { path: '/organizer', headers: { host: 'evil.example:8081' } },
    { path: '/organizer', headers: { 'x-forwarded-for': '203.0.113.5' } },
    { method: 'POST', path: '/events', headers: FORM, body: 'name=P&takingPart=no' }
  ];
  for (const request of cases) {
    const response = await rawRequest(app.hostUrl, request);
    assert.equal(response.status, 404, request.path);
    assert.equal(response.body, reference.body, request.path);
    assert.equal(response.headers['content-security-policy'], CSP);
  }
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM event').n, 0);
  // U5: the hosting computer's own Host now gets the no-event page, and the
  // stylesheet is served.
  const hostPage = await rawRequest(app.hostUrl, { path: '/organizer', headers: { host: `127.0.0.1:${port}` } });
  assert.equal(hostPage.status, 200);
  assert.ok(hostPage.body.includes('No event has been set up yet.'));
  assert.equal(hostPage.headers['content-security-policy'], CSP);
  const css = await rawRequest(app.hostUrl, { path: '/site.css' });
  assert.equal(css.status, 200);
  assert.equal(css.headers['content-security-policy'], CSP);
});

test('both listeners use the slow-connection limits (security-design.md)', () => {
  for (const server of [app.servers.main, app.servers.host]) {
    assert.equal(server.headersTimeout, 5000);
    assert.equal(server.requestTimeout, 10000);
    assert.equal(server.keepAliveTimeout, 5000);
    assert.equal(server.maxConnections, 50);
  }
});
