// draw.clearAll and access.clearAll for deleting the event (BR5.1, AC6.3.3).
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { makeBlocks } from './helpers.js';

let blocks;
afterEach(async () => {
  await blocks.cleanup();
});

const tx = (fn) => blocks.store.inTransaction(fn);

async function drawnEventWithThree() {
  blocks = await makeBlocks();
  const organizerSecret = tx(() => {
    blocks.event.createEvent({ name: 'Office Party', takingPart: 'no' });
    return blocks.access.createOrganizerSecret();
  });
  // U4 BR1.1: the draw needs at least 3, so Dee joins too.
  const secrets = ['Ana', 'Ben', 'Dee', 'Cy'].map((name) =>
    tx(() => blocks.guests.join({ name, email: `${name.toLowerCase()}@example.com`, answers: {} })).personalSecret
  );
  const removedSecret = secrets.pop();
  tx(() => blocks.guests.removeGuest(blocks.access.resolve(removedSecret).guestId));
  tx(() => blocks.draw.runDraw());
  return { organizerSecret, secrets, removedSecret };
}

test('draw.clearAll removes every match', async () => {
  await drawnEventWithThree();
  assert.equal(blocks.store.get('SELECT COUNT(*) AS n FROM "match"').n, 3);
  assert.deepEqual(tx(() => blocks.draw.clearAll()), { kind: 'ok' });
  assert.equal(blocks.store.get('SELECT COUNT(*) AS n FROM "match"').n, 0);
});

test('access.clearAll removes organizer, guest and removed-marker secrets; every old secret resolves to none (AC6.3.3)', async () => {
  const { organizerSecret, secrets, removedSecret } = await drawnEventWithThree();
  assert.deepEqual(blocks.access.resolve(removedSecret), { kind: 'removed' });
  assert.deepEqual(tx(() => blocks.access.clearAll()), { kind: 'ok' });
  assert.equal(blocks.store.get('SELECT COUNT(*) AS n FROM link_secret').n, 0);
  for (const secret of [organizerSecret, ...secrets, removedSecret]) {
    assert.equal(blocks.access.resolve(secret), null);
  }
});

test('the four clearAll steps in foreign-key order empty every table', async () => {
  await drawnEventWithThree();
  tx(() => {
    blocks.draw.clearAll();
    blocks.guests.clearAll();
    blocks.access.clearAll();
    blocks.event.deleteEvent();
  });
  for (const table of ['"match"', 'answer', 'guest', 'link_secret', 'question', 'event']) {
    assert.equal(blocks.store.get(`SELECT COUNT(*) AS n FROM ${table}`).n, 0, table);
  }
});
