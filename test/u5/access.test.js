// Access block for U5 (contract C2 access; functional-spec.md "Additions to
// C2"): personalSecretFor, organizerSecret and isHostRequest (BR1.2, BR2.2,
// BR3.1, BR2.1, R-01).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { makeBlocks } from '../u2/helpers.js';
import { isHostRequest } from '../../src/logic/host-check.js';
import { createAccessBlock } from '../../src/blocks/access.js';

let blocks;
const tx = (fn) => blocks.store.inTransaction(fn);
const join = (name, email) => tx(() => blocks.guests.join({ name, email, answers: {} }));

beforeEach(async () => {
  blocks = await makeBlocks();
});
afterEach(async () => {
  await blocks.cleanup();
});

const createEvent = () =>
  tx(() => {
    blocks.event.createEvent({ name: 'Office Party', giftExpectations: '', takingPart: 'no' });
    return blocks.access.createOrganizerSecret();
  });

test('personalSecretFor gives the live guest secret of a joined guest (BR1.2)', () => {
  createEvent();
  const ana = join('Ana', 'ana@example.com');
  const ben = join('Ben', 'ben@example.com');
  assert.equal(blocks.access.personalSecretFor(ana.guest.guestId), ana.personalSecret);
  assert.equal(blocks.access.personalSecretFor(ben.guest.guestId), ben.personalSecret);
});

test('personalSecretFor gives none for an unknown id, an empty id and a non-string (BR1.2, NFR9.1)', () => {
  createEvent();
  join('Ana', 'ana@example.com');
  assert.equal(blocks.access.personalSecretFor('no-such-guest'), null);
  assert.equal(blocks.access.personalSecretFor(''), null);
  assert.equal(blocks.access.personalSecretFor(undefined), null);
});

test('personalSecretFor gives none for a withdrawn guest; after rejoining it gives the new secret and the old one stays removed (BR1.2)', () => {
  createEvent();
  const first = join('Ana', 'ana@example.com');
  tx(() => blocks.guests.removeGuest(first.guest.guestId));
  assert.equal(blocks.access.personalSecretFor(first.guest.guestId), null);
  const again = join('Ana', 'ana@example.com');
  assert.equal(blocks.access.personalSecretFor(again.guest.guestId), again.personalSecret);
  assert.notEqual(again.personalSecret, first.personalSecret);
  assert.deepEqual(blocks.access.resolve(first.personalSecret), { kind: 'removed' });
});

test('personalSecretFor never answers the organizer secret (BR1.2)', () => {
  const organizer = createEvent();
  assert.equal(blocks.access.personalSecretFor(null), null);
  const ana = join('Ana', 'ana@example.com');
  assert.notEqual(blocks.access.personalSecretFor(ana.guest.guestId), organizer);
});

test('organizerSecret gives the secret that resolves to organizer (BR2.2, BR3.1)', () => {
  assert.equal(blocks.access.organizerSecret(), null, 'none before an event exists');
  const secret = createEvent();
  assert.equal(blocks.access.organizerSecret(), secret);
  assert.deepEqual(blocks.access.resolve(blocks.access.organizerSecret()), { kind: 'organizer' });
});

test('organizerSecret gives none after the event is deleted (BR2.3, R-01)', () => {
  createEvent();
  join('Ana', 'ana@example.com');
  tx(() => {
    blocks.guests.clearAll();
    blocks.access.clearAll();
    blocks.event.deleteEvent();
  });
  assert.equal(blocks.access.organizerSecret(), null);
});

// Revision 2, BR1.1, NFR6.2: every live guest secret in one read.
test('liveGuestSecrets gives a Map of guest id to live secret for every joined guest (BR1.1, NFR6.2)', () => {
  createEvent();
  const ana = join('Ana', 'ana@example.com');
  const ben = join('Ben', 'ben@example.com');
  const secrets = blocks.access.liveGuestSecrets();
  assert.ok(secrets instanceof Map);
  assert.deepEqual([...secrets.entries()].sort(), [
    [ana.guest.guestId, ana.personalSecret],
    [ben.guest.guestId, ben.personalSecret]
  ].sort());
});

test('liveGuestSecrets leaves out a withdrawn guest; after a rejoin the new secret is there and the old one is not (BR1.1, BR1.4)', () => {
  createEvent();
  const first = join('Ana', 'ana@example.com');
  const ben = join('Ben', 'ben@example.com');
  tx(() => blocks.guests.removeGuest(first.guest.guestId));
  assert.deepEqual([...blocks.access.liveGuestSecrets().keys()], [ben.guest.guestId]);
  const again = join('Ana', 'ana@example.com');
  const secrets = blocks.access.liveGuestSecrets();
  assert.equal(secrets.get(again.guest.guestId), again.personalSecret);
  assert.ok(![...secrets.values()].includes(first.personalSecret), 'the old secret is not live');
  assert.equal(secrets.size, 2);
});

test('liveGuestSecrets is an empty Map with no guests, and never holds the organizer secret (BR1.1, NFR1.2)', () => {
  assert.equal(blocks.access.liveGuestSecrets().size, 0, 'no event');
  const organizer = createEvent();
  const secrets = blocks.access.liveGuestSecrets();
  assert.ok(secrets instanceof Map);
  assert.equal(secrets.size, 0);
  join('Ana', 'ana@example.com');
  assert.ok(![...blocks.access.liveGuestSecrets().values()].includes(organizer));
});

test('liveGuestSecrets makes one store read and no write (NFR6.2, NFR7.2)', () => {
  createEvent();
  for (const name of ['Ana', 'Ben', 'Cy', 'Dee']) {
    join(name, `${name.toLowerCase()}@example.com`);
  }
  const calls = [];
  const counting = new Proxy(blocks.store, {
    get(target, key) {
      const value = target[key];
      return typeof value === 'function' ? (...args) => { calls.push(key); return value.apply(target, args); } : value;
    }
  });
  const access = createAccessBlock({ store: counting, random: { bytes: () => Buffer.alloc(16) }, now: () => '' });
  assert.equal(access.liveGuestSecrets().size, 4);
  assert.deepEqual(calls, ['all']);
});

test('access.isHostRequest gives the same answers as the pure function (BR2.1)', () => {
  const good = { listener: 'host', remoteAddress: '127.0.0.1', hostHeader: '127.0.0.1:8081', headerNames: ['host', 'accept'], boundPort: 8081 };
  const cases = [
    good,
    { ...good, listener: 'main' },
    { ...good, remoteAddress: '192.168.1.5' },
    { ...good, hostHeader: 'evil.example:8081' },
    { ...good, headerNames: ['host', 'x-forwarded-for'] }
  ];
  for (const facts of cases) {
    assert.equal(blocks.access.isHostRequest(facts), isHostRequest(facts), JSON.stringify(facts));
  }
  assert.equal(blocks.access.isHostRequest(good), true);
});
