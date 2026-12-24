// The pure host check (BR2.1, NFR2.3; security-design.md Pattern 3): TRUE
// only on the host-only listener, from the computer's own address, with the
// listener's own Host and no forwarding header.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isHostRequest, FORWARDING_HEADERS } from '../../src/logic/host-check.js';

const PORT = 8081;
const good = (change = {}) => ({
  listener: 'host',
  remoteAddress: '127.0.0.1',
  hostHeader: `127.0.0.1:${PORT}`,
  headerNames: ['host', 'user-agent', 'accept'],
  boundPort: PORT,
  ...change
});

test('TRUE from 127.0.0.1, ::1 and ::ffff:127.0.0.1 with Host 127.0.0.1 or localhost on the bound port, any case (BR2.1)', () => {
  for (const remoteAddress of ['127.0.0.1', '::1', '::ffff:127.0.0.1']) {
    for (const hostHeader of [`127.0.0.1:${PORT}`, `localhost:${PORT}`, `LOCALHOST:${PORT}`, `LocalHost:${PORT}`]) {
      assert.equal(isHostRequest(good({ remoteAddress, hostHeader })), true, `${remoteAddress} ${hostHeader}`);
    }
  }
});

test('FALSE on the main listener, even with every other fact right (BR2.1, BR4.1)', () => {
  assert.equal(isHostRequest(good({ listener: 'main' })), false);
});

test('FALSE from another address (BR2.1)', () => {
  for (const remoteAddress of ['192.168.1.5', '10.0.0.2', '::ffff:192.168.1.5', '', undefined]) {
    assert.equal(isHostRequest(good({ remoteAddress })), false, String(remoteAddress));
  }
});

test('FALSE with a foreign Host, another port, no port or no Host (BR2.1)', () => {
  for (const hostHeader of [`evil.example:${PORT}`, '127.0.0.1:9999', '127.0.0.1', 'localhost', '', undefined, `127.0.0.1:${PORT}.evil.example`]) {
    assert.equal(isHostRequest(good({ hostHeader })), false, String(hostHeader));
  }
});

test('the port is the one actually bound, not a configured one (BR2.1, R-06)', () => {
  assert.equal(isHostRequest(good({ boundPort: 54321, hostHeader: '127.0.0.1:54321' })), true);
  assert.equal(isHostRequest(good({ boundPort: 54321, hostHeader: `127.0.0.1:${PORT}` })), false);
});

test('FALSE with each forwarding header on its own (BR2.1, NFR2.3)', () => {
  const names = ['forwarded', 'via', 'x-forwarded-for', 'x-forwarded-host', 'x-forwarded-proto', 'x-real-ip', 'tailscale-funnel-request', 'tailscale-user-login'];
  for (const name of names) {
    assert.equal(isHostRequest(good({ headerNames: ['host', name] })), false, name);
    assert.equal(isHostRequest(good({ headerNames: ['host', name.toUpperCase()] })), false, `${name} upper case`);
  }
});

test('FORWARDING_HEADERS names forwarded, via and x-real-ip; x-forwarded-* and tailscale-* are caught by prefix', () => {
  assert.deepEqual([...FORWARDING_HEADERS].sort(), ['forwarded', 'via', 'x-real-ip']);
  assert.equal(isHostRequest(good({ headerNames: ['x-forwarded-anything'] })), false);
  assert.equal(isHostRequest(good({ headerNames: ['tailscale-anything'] })), false);
  assert.equal(isHostRequest(good({ headerNames: ['x-requested-with', 'viaduct'] })), true, 'similar names are not forwarding headers');
});
