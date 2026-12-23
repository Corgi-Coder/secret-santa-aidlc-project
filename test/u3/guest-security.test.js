// U3 security over real HTTP (NFR2.1-NFR2.5, NFR3.1, NFR11.1, NFR11.2;
// security-design.md Pattern 1-6): the guestRoute guard on every /p/
// address, cross-site changes, body checks, headers, plain text and logging.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, createEventVia, currentEventId, seedQuestions, joinAs, postForm, saveJson, rawRequest, secretOf, snapshot } from './helpers.js';

const CSP = "default-src 'self'; script-src 'self'; style-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
const XSS = '<b>x</b><script>alert(1)</script>';
const ESCAPED = '&lt;b&gt;x&lt;/b&gt;&lt;script&gt;alert(1)&lt;/script&gt;';
const fault = { on: false };

// Throws while fault.on is set, on the name update of a field save.
function faultyStore(store) {
  return {
    ...store,
    run(sql, ...params) {
      if (fault.on && sql.startsWith('UPDATE guest SET name')) {
        throw new Error(`injected fault while saving ${params[0]}`);
      }
      return store.run(sql, ...params);
    }
  };
}

let app;
let organizerPath;
let eventId;
let questionId;
let ana;
beforeEach(async () => {
  fault.on = false;
  app = await startTestApp({ wrapStore: faultyStore });
  organizerPath = await createEventVia(app, { name: XSS });
  eventId = currentEventId(app.store);
  [questionId] = seedQuestions(app.store, [{ text: 'Hobbies?', required: false }]);
  ana = await joinAs(app, { name: 'Ana Alpha', email: 'ana@example.com' });
  await joinAs(app, { name: 'Ben Bravo', email: 'ben@example.com' });
});
afterEach(async () => {
  await app.close();
});

// Every U3 address under /p/, with how it is called.
const ADDRESSES = [
  { suffix: '', method: 'GET' },
  { suffix: '/welcome', method: 'GET' },
  { suffix: '', method: 'POST', form: 'name=Mallory' },
  { suffix: '/fields/name', method: 'PATCH', json: { value: 'Mallory' } },
  { suffix: '/withdraw', method: 'GET' },
  { suffix: '/withdraw', method: 'POST', form: '' }
];

function call(base, address, headers = {}) {
  const path = `${base}${address.suffix}`;
  if (address.json !== undefined) {
    return rawRequest(app.mainUrl, { method: address.method, path, headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(address.json) });
  }
  if (address.form !== undefined) {
    return rawRequest(app.mainUrl, { method: 'POST', path, headers: { 'content-type': 'application/x-www-form-urlencoded', ...headers }, body: address.form });
  }
  return rawRequest(app.mainUrl, { method: address.method, path, headers });
}

test('every /p/ address with a wrong secret, the organizer\'s secret or none gets the identical not-found and changes nothing (NFR2.1)', async () => {
  const before = snapshot(app.store);
  const organizerSecret = organizerPath.slice(3);
  for (const address of ADDRESSES) {
    const label = `${address.method} ${address.suffix}`;
    const wrong = await call('/p/AAAAAAAAAAAAAAAAAAAAAA', address);
    const organizer = await call(`/p/${organizerSecret}`, address);
    const none = await call('/p/', address);
    assert.equal(wrong.status, 404, label);
    assert.equal(organizer.status, 404, label);
    assert.equal(none.status, 404, `${label} without a secret`);
    assert.equal(wrong.body, organizer.body, label);
    if (address.json) {
      assert.equal(wrong.body, '{"error":"not-found"}', label);
    } else {
      assert.ok(wrong.body.includes("We couldn't find that link."), label);
    }
  }
  assert.equal(snapshot(app.store), before);
});

test('cross-site changes are refused and change nothing; same-origin with Origin: null is stored (NFR2.3)', async () => {
  const before = snapshot(app.store);
  for (const address of ADDRESSES.filter((item) => item.method !== 'GET')) {
    const response = await call(ana, address, { 'sec-fetch-site': 'cross-site', origin: 'https://evil.example' });
    assert.equal(response.status, 404, `${address.method} ${address.suffix}`);
  }
  assert.equal(snapshot(app.store), before);
  const patch = await saveJson(`${app.mainUrl}${ana}/fields/name`, 'PATCH', { value: 'Ana by the page' });
  assert.equal(patch.status, 200);
  const form = await postForm(`${app.mainUrl}${ana}`, { name: 'Ana by the form' });
  assert.equal(form.status, 200);
  assert.equal(app.store.get("SELECT name FROM guest WHERE email_key = 'ana@example.com'").name, 'Ana by the form');
  const unmarked = await call(ana, { suffix: '/fields/name', method: 'PATCH', json: { value: 'No header' } });
  assert.equal(unmarked.status, 200, 'requests without Sec-Fetch-Site are accepted');
});

test('a field save needs application/json and a JSON object; a 65 KB save or form is refused 400 (NFR2.4, NFR2.5)', async () => {
  const path = `${ana}/fields/name`;
  for (const [type, body] of [['text/plain', '{"value":"x"}'], ['application/x-www-form-urlencoded', 'value=x'], ['application/json', '{"value":'], ['application/json', '["x"]']]) {
    const response = await rawRequest(app.mainUrl, { method: 'PATCH', path, headers: { 'content-type': type }, body });
    assert.equal(response.status, 400, `${type} ${body}`);
    assert.equal(JSON.parse(response.body).error, 'invalid');
  }
  const big = await rawRequest(app.mainUrl, { method: 'PATCH', path, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ value: 'x'.repeat(65 * 1024) }) });
  assert.equal(big.status, 400);
  assert.equal(JSON.parse(big.body).error, 'invalid');
  const bigForm = await rawRequest(app.mainUrl, { method: 'POST', path: ana, headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: `name=${'x'.repeat(65 * 1024)}` });
  assert.equal(bigForm.status, 400);
  assert.equal(app.store.get("SELECT name FROM guest WHERE email_key = 'ana@example.com'").name, 'Ana Alpha');
});

test('CSP, nosniff, no-store and no-referrer on every U3 page and JSON answer (NFR2.2, NFR2.5)', async () => {
  const removed = await joinAs(app, { name: 'Cy', email: 'cy@example.com' });
  await postForm(`${app.mainUrl}${removed}/withdraw`, {});
  const requests = [
    { path: `/e/${eventId}`, secret: false },
    { path: ana, secret: true },
    { path: `${ana}/withdraw`, secret: true },
    { path: removed, secret: true },
    { path: `${ana}/fields/name`, method: 'PATCH', headers: { 'content-type': 'application/json' }, body: '{"value":"Ana"}', secret: true, json: true },
    { path: `${ana}/fields/nope`, method: 'PATCH', headers: { 'content-type': 'application/json' }, body: '{"value":"Ana"}', secret: true, json: true },
    { path: ana, method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'name=', secret: true },
    { path: `${removed}/withdraw`, method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: '', secret: true, redirect: true }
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
    } else if (!request.redirect) {
      assert.ok(!/<script>|<style>|style="| on[a-z]+="/.test(response.body), `inline script or style in ${label}`);
    }
  }
});

test('markup typed as a name, an answer and the event name comes back as text on S5, in the C-04 text and on S2 (NFR3.1)', async () => {
  const typed = await joinAs(app, { name: XSS, email: 'xss@example.com', answers: { [questionId]: XSS } });
  const pages = [typed, `${typed}/withdraw`, organizerPath, `/e/${eventId}`];
  for (const path of pages) {
    const body = await (await fetch(`${app.mainUrl}${path}`)).text();
    assert.ok(body.includes(ESCAPED), `not escaped on ${path}`);
    assert.ok(!body.includes('<script>alert(1)'), `raw script on ${path}`);
  }
  const entry = await (await fetch(`${app.mainUrl}${typed}`)).text();
  assert.ok(entry.includes(`data-event-name="${ESCAPED}"`), 'the C-04 text comes from an escaped attribute');
  assert.equal(entry.split(ESCAPED).length - 1 >= 3, true, 'name, answer and event name');
  const saved = await saveJson(`${app.mainUrl}${typed}/fields/name`, 'PATCH', { value: XSS });
  assert.deepEqual(await saved.json(), { value: XSS }, 'JSON carries it as a plain string');
});

test('refusals write nothing to the error log; a forced fault writes one line with *** for the secret (NFR11.1, NFR11.2)', async () => {
  await saveJson(`${app.mainUrl}${ana}/fields/name`, 'PATCH', { value: '' });
  await saveJson(`${app.mainUrl}${ana}/fields/nope`, 'PATCH', { value: 'x' });
  await saveJson(`${app.mainUrl}${ana}/fields/email`, 'PATCH', { value: 'ben@example.com' });
  await postForm(`${app.mainUrl}${ana}`, { email: 'bad' });
  await fetch(`${app.mainUrl}/p/AAAAAAAAAAAAAAAAAAAAAA`);
  assert.equal(await app.readLog(), '');
  fault.on = true;
  const response = await saveJson(`${app.mainUrl}${ana}/fields/name`, 'PATCH', { value: 'Zelda Faultfinder' });
  assert.equal(response.status, 500);
  const lines = (await app.readLog()).trim().split('\n');
  assert.equal(lines.length, 1);
  assert.ok(lines[0].includes('\tPATCH\t/p/***/fields/name\tfailed\tError\t'));
  for (const forbidden of [secretOf(ana), 'Zelda', 'Ana', 'injected']) {
    assert.ok(!lines[0].includes(forbidden), `log contains ${forbidden}`);
  }
  assert.equal(app.store.get("SELECT name FROM guest WHERE email_key = 'ana@example.com'").name, 'Ana Alpha', 'rolled back');
});
