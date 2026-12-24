// The guest route never reaches the host page (AC6.2.2; BR4.1 (1), BR2.4,
// NFR2.4): /organizer on the main listener, the only port Funnel forwards
// to, is S7a from any address and with any header.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, createEventVia, rawRequest } from './helpers.js';

const FORWARDING = ['forwarded', 'via', 'x-forwarded-for', 'x-forwarded-host', 'x-forwarded-proto', 'x-real-ip', 'tailscale-funnel-request', 'tailscale-user-login'];

let app;
let reference;
before(async () => {
  app = await startTestApp();
  await createEventVia(app);
  reference = (await rawRequest(app.mainUrl, { path: '/nothing' })).body;
});
after(async () => {
  await app.close();
});

async function expectS7a(request, label) {
  const response = await rawRequest(app.mainUrl, { path: '/organizer', ...request });
  assert.equal(response.status, 404, label);
  assert.equal(response.body, reference, label);
  assert.ok(!response.body.includes('/o/'), label);
}

test('from 127.0.0.1 with no extra headers: S7a (BR4.1 (1))', async () => {
  await expectS7a({}, 'plain');
});

test('with each forwarding header, as Funnel would add: S7a (BR4.1 (1), NFR2.4)', async () => {
  for (const name of FORWARDING) {
    await expectS7a({ headers: { [name]: '203.0.113.5' } }, name);
  }
});

test('with Host set to the base address, as a Funnel request arrives: S7a (BR4.1 (1))', async () => {
  await expectS7a({ headers: { host: 'santa.example.test' } }, 'base host');
  await expectS7a({ headers: { host: 'santa.example.test', 'x-forwarded-for': '203.0.113.5', 'tailscale-funnel-request': '?1' } }, 'base host with Funnel headers');
});

test('with Host set to the host-only port\'s own address: still S7a on the main listener (BR2.4)', async () => {
  const hostPort = new URL(app.hostUrl).port;
  await expectS7a({ headers: { host: `127.0.0.1:${hostPort}` } }, 'host-port Host');
});

test('POST /organizer on the main listener: S7a and nothing changes (BR2.4)', async () => {
  await expectS7a({ method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'a=b' }, 'POST');
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM event').n, 1);
});
