// GET /organizer on the host-only listener (US6.2; BR2.1-BR2.4, AC6.2.1,
// NFR2.3, NFR2.5, NFR2.6): the short page from the hosting computer, and the
// identical S7a for everything else.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  startTestApp,
  createEventVia,
  joinAs,
  postForm,
  rawRequest,
  hostGet,
  organizerUrl,
  organizerPath,
  valueOf,
  decode,
  TEST_BASE_URL
} from './helpers.js';

const CSP = "default-src 'self'; script-src 'self'; style-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
const FORWARDING = ['forwarded', 'via', 'x-forwarded-for', 'x-forwarded-host', 'x-forwarded-proto', 'x-real-ip', 'tailscale-funnel-request', 'tailscale-user-login'];

let app;
let port;
beforeEach(async () => {
  app = await startTestApp();
  port = Number(new URL(app.hostUrl).port);
});
afterEach(async () => {
  await app.close();
});

const s7a = async () => (await rawRequest(app.mainUrl, { path: '/nothing' })).body;

test('with an event: 200, "Opened on the hosting computer." and Show organizer link holding the link, Copy and Open the organizer page (BR2.2, AC6.2.1)', async () => {
  await createEventVia(app);
  const response = await hostGet(app);
  assert.equal(response.status, 200);
  const page = decode(response.body);
  const link = `${TEST_BASE_URL}${organizerPath(app.store)}`;
  assert.match(page, /<h1>Office Party 2026<\/h1>/);
  assert.match(page, /data-testid="host-notice"[^>]*>Opened on the hosting computer\.</);
  const details = page.match(/<details[^>]*data-testid="show-organizer-link"[^>]*>[\s\S]*?<\/details>/)?.[0];
  assert.ok(details, 'a <details> disclosure');
  assert.match(details, /<summary[^>]*>Show organizer link<\/summary>/);
  assert.match(details, /<label for="organizer-link">Organizer link — keep this private<\/label>/);
  assert.equal(valueOf(details, 'organizer-link-input'), link);
  assert.match(details, /data-testid="organizer-link-copy">Copy</);
  assert.match(details, new RegExp(`<a href="${link}" data-testid="open-organizer-page">Open the organizer page</a>`));
});

test('the host page holds no form and is no-store and no-referrer (BR2.2, NFR2.6)', async () => {
  await createEventVia(app);
  const response = await hostGet(app);
  assert.ok(!response.body.includes('<form'), 'nothing on it changes data');
  assert.equal(response.headers['referrer-policy'], 'no-referrer');
  assert.equal(response.headers['cache-control'], 'no-store');
  assert.equal(response.headers['content-security-policy'], CSP);
  assert.equal(response.headers['x-content-type-options'], 'nosniff');
});

test('localhost on the bound port works the same (BR2.1)', async () => {
  await createEventVia(app);
  const response = await hostGet(app, '/organizer', { host: `LocalHost:${port}` });
  assert.equal(response.status, 200);
  assert.ok(response.body.includes('Opened on the hosting computer.'));
});

// Owner, 2026-12-23: the link is this computer's main port, so it works with Funnel off.
test('with no event: "No event has been set up yet." and Create an event linking to this computer\'s main port (BR2.3)', async () => {
  const response = await hostGet(app);
  assert.equal(response.status, 200);
  const page = response.body;
  assert.match(page, /data-testid="host-no-event"[^>]*>No event has been set up yet\.</);
  assert.match(page, new RegExp(`<a href="http://127.0.0.1:${new URL(app.mainUrl).port}/" data-testid="create-event-link">Create an event</a>`));
  assert.ok(!page.includes('/o/'));
  assert.equal(response.headers['referrer-policy'], 'no-referrer');
});

test('after the event is deleted the host page shows the no-event page (BR2.3, NFR8.1)', async () => {
  await createEventVia(app);
  await joinAs(app, { name: 'Ana', email: 'ana@example.com' });
  const organizer = organizerUrl(app);
  assert.ok((await hostGet(app)).body.includes(organizerPath(app.store)));
  assert.equal((await postForm(`${organizer}/delete`, {})).status, 303);
  const page = (await hostGet(app)).body;
  assert.ok(page.includes('No event has been set up yet.'));
  assert.ok(!page.includes(new URL(organizer).pathname));
});

test('a foreign Host, a wrong port in Host and each forwarding header get S7a, byte for byte (BR2.1, BR2.4, NFR2.3)', async () => {
  await createEventVia(app);
  const reference = await s7a();
  const cases = [
    { host: `evil.example:${port}` },
    { host: `127.0.0.1:${port + 1}` },
    { host: `santa.example.test` },
    ...FORWARDING.map((name) => ({ [name]: name === 'forwarded' ? 'for=203.0.113.5' : '203.0.113.5' }))
  ];
  for (const headers of cases) {
    const response = await hostGet(app, '/organizer', headers);
    assert.equal(response.status, 404, JSON.stringify(headers));
    assert.equal(response.body, reference, JSON.stringify(headers));
  }
});

test('POST /organizer, GET /, GET /o/<secret> and GET /p/<secret> on the host port get S7a (BR2.4)', async () => {
  await createEventVia(app);
  const ana = await joinAs(app, { name: 'Ana', email: 'ana@example.com' });
  const reference = await s7a();
  const host = `127.0.0.1:${port}`;
  const requests = [
    { method: 'POST', path: '/organizer', headers: { host, 'content-type': 'application/x-www-form-urlencoded' }, body: 'a=b' },
    { path: '/', headers: { host } },
    { path: organizerPath(app.store), headers: { host } },
    { path: ana, headers: { host } },
    { path: '/organizer/', headers: { host } },
    { path: '/ORGANIZER', headers: { host } }
  ];
  for (const request of requests) {
    const response = await rawRequest(app.hostUrl, request);
    assert.equal(response.status, 404, `${request.method ?? 'GET'} ${request.path}`);
    assert.equal(response.body, reference);
  }
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM event').n, 1);
});

test('GET /site.css and /site.js on the host port are served (BR2.4)', async () => {
  for (const [file, type] of [['/site.css', 'text/css'], ['/site.js', 'text/javascript']]) {
    const response = await hostGet(app, file);
    assert.equal(response.status, 200, file);
    assert.ok(response.headers['content-type'].startsWith(type));
    assert.equal(response.headers['content-security-policy'], CSP);
  }
});
