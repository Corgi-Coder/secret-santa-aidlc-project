// U2 security over real HTTP (NFR2.1-NFR2.6, NFR3.1, security-design.md).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, createEventVia, currentEventId, joinVia, postForm, saveJson, rawRequest } from './helpers.js';

const CSP = "default-src 'self'; script-src 'self'; style-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
const XSS = '<b>x</b><script>alert(1)</script>';
const ESCAPED = '&lt;b&gt;x&lt;/b&gt;&lt;script&gt;alert(1)&lt;/script&gt;';

let app;
let organizerPath;
let eventId;
let personalPath;
let questionId;
beforeEach(async () => {
  app = await startTestApp();
  organizerPath = await createEventVia(app);
  eventId = currentEventId(app.store);
  questionId = (await (await saveJson(`${app.mainUrl}${organizerPath}/questions`, 'POST', { text: 'Hobbies?', required: false })).json()).questionId;
  personalPath = (await joinVia(app, eventId, { name: 'Ana Alpha', email: 'ana@example.com' })).replace(/\/welcome$/, '');
});
afterEach(async () => {
  await app.close();
});

// Every U2 address under /o/, with how it is called.
const addresses = () => [
  { suffix: '/expectations', method: 'PATCH', json: { value: 'Changed' } },
  { suffix: '/questions', method: 'POST', json: { text: 'New?', required: true } },
  { suffix: `/questions/${questionId}`, method: 'PATCH', json: { text: 'Changed?' } },
  { suffix: `/questions/${questionId}`, method: 'DELETE', json: undefined },
  { suffix: '/take-part', method: 'PUT', json: { takingPart: true } },
  { suffix: '/join', method: 'GET' },
  { suffix: '/join', method: 'POST', form: 'name=Mallory&email=mallory%40example.com' },
  { suffix: '/delete', method: 'GET' },
  { suffix: '/delete', method: 'POST', form: '' }
];

function call(base, address, headers = {}) {
  const path = `${base}${address.suffix}`;
  if (address.json !== undefined || address.method === 'DELETE') {
    return rawRequest(app.mainUrl, {
      method: address.method,
      path,
      headers: { 'content-type': 'application/json', ...headers },
      body: address.json === undefined ? undefined : JSON.stringify(address.json)
    });
  }
  if (address.form !== undefined) {
    return rawRequest(app.mainUrl, { method: 'POST', path, headers: { 'content-type': 'application/x-www-form-urlencoded', ...headers }, body: address.form });
  }
  return rawRequest(app.mainUrl, { method: address.method, path, headers });
}

function snapshot() {
  return JSON.stringify(['event', 'question', 'guest', 'answer', 'link_secret'].map((table) => app.store.all(`SELECT * FROM ${table} ORDER BY 1`)));
}

test('every U2 address with a personal secret or a wrong secret gets the identical not-found and changes nothing (NFR2.1)', async () => {
  const before = snapshot();
  for (const address of addresses()) {
    const personal = await call(personalPath.replace('/p/', '/o/'), address);
    const wrong = await call('/o/AAAAAAAAAAAAAAAAAAAAAA', address);
    const label = `${address.method} ${address.suffix}`;
    assert.equal(personal.status, 404, label);
    assert.equal(wrong.status, 404, label);
    assert.equal(personal.body, wrong.body, label);
    if (address.json !== undefined || address.method === 'DELETE') {
      assert.equal(personal.body, '{"error":"not-found"}', label);
    } else {
      assert.ok(personal.body.includes("We couldn&#39;t find that link.") || personal.body.includes("We couldn't find that link."), label);
    }
    const none = await call('/o/', address);
    assert.equal(none.status, 404, `${label} without a secret`);
  }
  assert.equal(snapshot(), before);
});

test('cross-site changes are refused and change nothing; same-origin with Origin: null is stored (NFR2.3)', async () => {
  const before = snapshot();
  for (const address of addresses().filter((item) => item.method !== 'GET')) {
    const response = await call(organizerPath, address, { 'sec-fetch-site': 'cross-site', origin: 'https://evil.example' });
    assert.equal(response.status, 404, `${address.method} ${address.suffix}`);
  }
  assert.equal(snapshot(), before);
  const ok = await call(organizerPath, { suffix: '/expectations', method: 'PATCH', json: { value: 'Saved by the page' } }, { 'sec-fetch-site': 'same-origin', origin: 'null' });
  assert.equal(ok.status, 200);
  assert.equal(app.store.get('SELECT gift_expectations FROM event').gift_expectations, 'Saved by the page');
  const unmarked = await call(organizerPath, { suffix: '/expectations', method: 'PATCH', json: { value: 'No header' } });
  assert.equal(unmarked.status, 200, 'requests without Sec-Fetch-Site are accepted');
});

test('JSON saves need application/json; another content type or broken JSON is 400 invalid (NFR2.4)', async () => {
  const path = `${organizerPath}/expectations`;
  for (const [type, body] of [['text/plain', '{"value":"x"}'], ['application/x-www-form-urlencoded', 'value=x'], ['application/json', '{"value":']]) {
    const response = await rawRequest(app.mainUrl, { method: 'PATCH', path, headers: { 'content-type': type }, body });
    assert.equal(response.status, 400, type);
    assert.equal(JSON.parse(response.body).error, 'invalid');
  }
  const withCharset = await rawRequest(app.mainUrl, { method: 'PATCH', path, headers: { 'content-type': 'application/json; charset=utf-8' }, body: '{"value":"ok"}' });
  assert.equal(withCharset.status, 200);
});

test('a 65 KB save is refused 400 invalid without storing (NFR2.5)', async () => {
  const body = JSON.stringify({ value: 'x'.repeat(65 * 1024) });
  const response = await rawRequest(app.mainUrl, { method: 'PATCH', path: `${organizerPath}/expectations`, headers: { 'content-type': 'application/json' }, body });
  assert.equal(response.status, 400);
  assert.equal(JSON.parse(response.body).error, 'invalid');
  assert.equal(app.store.get('SELECT gift_expectations FROM event').gift_expectations, 'Spend about $25.');
});

test('CSP, nosniff, no-store and no-referrer on every new page and JSON answer (NFR2.2, NFR2.5)', async () => {
  const requests = [
    { path: '/', secret: false },
    { path: organizerPath, secret: true },
    { path: `${organizerPath}/join`, secret: true },
    { path: `${organizerPath}/delete`, secret: true },
    { path: `${organizerPath}/expectations`, method: 'PATCH', headers: { 'content-type': 'application/json' }, body: '{"value":"x"}', secret: true, json: true },
    { path: `${organizerPath}/questions`, method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"text":"Q?","required":true}', secret: true, json: true },
    { path: `${organizerPath}/take-part`, method: 'PUT', headers: { 'content-type': 'application/json' }, body: '{"takingPart":false}', secret: true, json: true },
    { path: '/deleted/AAAAAAAAAAAAAAAAAAAAAA', secret: true }
  ];
  for (const request of requests) {
    const response = await rawRequest(app.mainUrl, request);
    const label = `${request.method ?? 'GET'} ${request.path}`;
    assert.equal(response.headers['content-security-policy'], CSP, label);
    assert.equal(response.headers['x-content-type-options'], 'nosniff', label);
    assert.equal(response.headers['cache-control'], 'no-store', label);
    if (request.secret) {
      assert.equal(response.headers['referrer-policy'], 'no-referrer', label);
    }
    if (request.json) {
      assert.equal(response.headers['content-type'], 'application/json; charset=utf-8', label);
    } else {
      assert.ok(!/<script>|<style>|style="| on[a-z]+="/.test(response.body), `inline script or style in ${label}`);
    }
  }
});

test('markup typed as a question and as expectations comes back as text on S2, S3, the entry page and S6 (NFR3.1)', async () => {
  await saveJson(`${app.mainUrl}${organizerPath}/expectations`, 'PATCH', { value: XSS });
  await saveJson(`${app.mainUrl}${organizerPath}/questions/${questionId}`, 'PATCH', { text: XSS });
  const pages = { S2: organizerPath, S3: `/e/${eventId}`, entry: personalPath, organizerJoin: `${organizerPath}/join` };
  for (const [label, path] of Object.entries(pages)) {
    const page = await (await fetch(`${app.mainUrl}${path}`)).text();
    assert.ok(page.includes(ESCAPED), `not escaped on ${label}`);
    assert.ok(!page.includes('<script>alert(1)'), `raw script on ${label}`);
  }
  await joinVia(app, eventId, { name: 'Ben Bravo', email: 'ben@example.com' });
  await postForm(`${app.mainUrl}${organizerPath}/draw`, {});
  for (const path of [personalPath, organizerPath]) {
    const page = await (await fetch(`${app.mainUrl}${path}`)).text();
    assert.ok(page.includes(ESCAPED), `not escaped on ${path} after the draw`);
    assert.ok(!page.includes('<script>alert(1)'));
  }
});

test('the page script finds rows by data attributes; S2 carries the question id only in data-question-id (NFR3.2)', async () => {
  const page = await (await fetch(`${app.mainUrl}${organizerPath}`)).text();
  assert.ok(page.includes(`data-question-id="${questionId}"`));
  assert.equal(page.split(questionId).length - 1, 1, 'the id appears once, as a data attribute');
});
