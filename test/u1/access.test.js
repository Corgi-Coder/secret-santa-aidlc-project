// Access block: link secrets (BR2.1, BR2.2, BR2.6, NFR2.1).
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { makeBlocks } from './helpers/blocks.js';
import { makeToken } from '../../src/blocks/access.js';

const TOKEN = /^[A-Za-z0-9_-]{22}$/;

let blocks;
afterEach(async () => {
  await blocks.cleanup();
});

// Hands out the given 16-byte buffers in order.
function queuedBytes(buffers) {
  const queue = [...buffers];
  return {
    bytes: () => queue.shift(),
    float: () => 0.5
  };
}

test('makeToken writes 16 random bytes as 22 base64url characters (BR2.1)', async () => {
  blocks = await makeBlocks();
  const token = makeToken({ bytes: () => Buffer.alloc(16, 0xff) });
  assert.equal(token, '_____________________w');
  assert.match(token, TOKEN);
});

test('an organizer secret is 22 URL-safe characters and resolves as organizer only', async () => {
  blocks = await makeBlocks();
  const secret = blocks.store.inTransaction(() => blocks.access.createOrganizerSecret());
  assert.match(secret, TOKEN);
  assert.deepEqual(blocks.access.resolve(secret), { kind: 'organizer' });
});

test('a personal secret resolves as guest with its guest id (BR2.2)', async () => {
  blocks = await makeBlocks();
  const secret = blocks.store.inTransaction(() => blocks.access.createPersonalSecret('guest-1'));
  assert.match(secret, TOKEN);
  assert.deepEqual(blocks.access.resolve(secret), { kind: 'guest', guestId: 'guest-1' });
});

test('unknown, empty and mistyped secrets resolve to nothing', async () => {
  blocks = await makeBlocks();
  const secret = blocks.store.inTransaction(() => blocks.access.createOrganizerSecret());
  assert.equal(blocks.access.resolve('nope'), null);
  assert.equal(blocks.access.resolve(''), null);
  assert.equal(blocks.access.resolve(undefined), null);
  assert.equal(blocks.access.resolve(secret.slice(0, -1)), null);
  assert.equal(blocks.access.resolve(`${secret}x`), null);
});

test('1,000 secrets are all different (NFR2.1)', async () => {
  blocks = await makeBlocks();
  const secrets = new Set();
  blocks.store.inTransaction(() => {
    for (let i = 0; i < 1000; i += 1) {
      secrets.add(blocks.access.createPersonalSecret(`guest-${i}`));
    }
  });
  assert.equal(secrets.size, 1000);
});

test('a colliding secret is drawn again (BR2.1)', async () => {
  const first = Buffer.alloc(16, 1);
  const second = Buffer.alloc(16, 2);
  blocks = await makeBlocks({ random: queuedBytes([first, first, second]) });
  const a = blocks.store.inTransaction(() => blocks.access.createOrganizerSecret());
  const b = blocks.store.inTransaction(() => blocks.access.createPersonalSecret('guest-1'));
  assert.equal(a, first.toString('base64url'));
  assert.equal(b, second.toString('base64url'));
});

test('three collisions in a row fail instead of looping', async () => {
  const same = Buffer.alloc(16, 7);
  blocks = await makeBlocks({ random: queuedBytes([same, same, same, same]) });
  blocks.store.inTransaction(() => blocks.access.createOrganizerSecret());
  assert.throws(
    () => blocks.store.inTransaction(() => blocks.access.createPersonalSecret('guest-1')),
    /unique/
  );
});

test('revoking a personal secret leaves a removed marker that keeps its subject (BR2.6)', async () => {
  blocks = await makeBlocks();
  const secret = blocks.store.inTransaction(() => blocks.access.createPersonalSecret('guest-1'));
  blocks.store.inTransaction(() => blocks.access.revokePersonalSecret('guest-1'));
  assert.deepEqual(blocks.access.resolve(secret), { kind: 'removed' });
  const row = blocks.store.get('SELECT kind, subject_id FROM link_secret WHERE secret = ?', secret);
  assert.deepEqual({ ...row }, { kind: 'removed', subject_id: 'guest-1' });
});
