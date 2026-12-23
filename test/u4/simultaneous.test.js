// Simultaneous actions with the draw (scalability-design.md; BR3.1, BR3.2;
// NFR10.1-NFR10.3, AC4.5.1, AC4.5.2). Each transaction runs whole, so the
// outcome is always one of the two orders: both orders are run directly on
// the blocks (no timing), then each pair is sent together over HTTP 20 times
// on fresh databases.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeBlocks } from '../u1/helpers/blocks.js';
import { startTestApp, createEventVia, currentEventId, seedGuests, joinAs, postForm, postDraw, matchCount } from './helpers.js';

const ROUNDS = 20;

// ---- Both orders on the blocks ---------------------------------------------

async function blocksWith(count) {
  const blocks = await makeBlocks();
  const tx = (fn) => blocks.store.inTransaction(fn);
  tx(() => blocks.event.createEvent({ name: 'Party', giftExpectations: '', takingPart: 'no' }));
  const ids = Array.from({ length: count }, (_, index) =>
    tx(() => blocks.guests.join({ name: `Guest ${index}`, email: `guest${index}@example.com`, answers: {} })).guest.guestId
  );
  const counts = () => ({
    guests: blocks.store.get('SELECT COUNT(*) AS n FROM guest').n,
    matches: blocks.store.get('SELECT COUNT(*) AS n FROM "match"').n
  });
  const matched = (guestId) => blocks.store.get('SELECT 1 AS found FROM "match" WHERE giver_guest_id = ? OR recipient_guest_id = ?', guestId, guestId) !== undefined;
  return { blocks, tx, ids, counts, matched };
}

const lateJoin = (setup) => setup.tx(() => setup.blocks.guests.join({ name: 'Late', email: 'late@example.com', answers: {} }));

test('draw, draw: the first draws, the second is refused already-drawn; one set of matches (NFR10.1)', async () => {
  const setup = await blocksWith(3);
  try {
    assert.equal(setup.tx(() => setup.blocks.draw.runDraw()).kind, 'ok');
    assert.equal(setup.tx(() => setup.blocks.draw.runDraw()).reason, 'already-drawn');
    assert.deepEqual(setup.counts(), { guests: 3, matches: 3 });
  } finally {
    await setup.blocks.cleanup();
  }
});

test('join then draw: the joiner is matched; draw then join: the join is refused closed (NFR10.2, BR3.2)', async () => {
  const joinFirst = await blocksWith(3);
  try {
    const joined = lateJoin(joinFirst);
    assert.equal(joined.kind, 'ok');
    assert.equal(joinFirst.tx(() => joinFirst.blocks.draw.runDraw()).kind, 'ok');
    assert.deepEqual(joinFirst.counts(), { guests: 4, matches: 4 });
    assert.ok(joinFirst.matched(joined.guest.guestId));
  } finally {
    await joinFirst.blocks.cleanup();
  }
  const drawFirst = await blocksWith(3);
  try {
    assert.equal(drawFirst.tx(() => drawFirst.blocks.draw.runDraw()).kind, 'ok');
    const refused = lateJoin(drawFirst);
    assert.equal(refused.reason, 'drawn');
    assert.deepEqual(drawFirst.counts(), { guests: 3, matches: 3 });
  } finally {
    await drawFirst.blocks.cleanup();
  }
});

test('withdraw then draw with 4: 3 matched, the leaver unmatched; draw then withdraw: refused, still matched (NFR10.3)', async () => {
  const withdrawFirst = await blocksWith(4);
  try {
    const leaver = withdrawFirst.ids[0];
    assert.equal(withdrawFirst.tx(() => withdrawFirst.blocks.guests.removeGuest(leaver)).kind, 'ok');
    assert.equal(withdrawFirst.tx(() => withdrawFirst.blocks.draw.runDraw()).kind, 'ok');
    assert.deepEqual(withdrawFirst.counts(), { guests: 3, matches: 3 });
    assert.equal(withdrawFirst.matched(leaver), false);
  } finally {
    await withdrawFirst.blocks.cleanup();
  }
  const drawFirst = await blocksWith(4);
  try {
    assert.equal(drawFirst.tx(() => drawFirst.blocks.draw.runDraw()).kind, 'ok');
    assert.equal(drawFirst.tx(() => drawFirst.blocks.guests.removeGuest(drawFirst.ids[0])).reason, 'drawn');
    assert.deepEqual(drawFirst.counts(), { guests: 4, matches: 4 });
    assert.ok(drawFirst.matched(drawFirst.ids[0]));
  } finally {
    await drawFirst.blocks.cleanup();
  }
});

test('withdraw then draw with 3: the draw is refused too-few, no matches; draw then withdraw: refused, all matched (NFR10.3)', async () => {
  const withdrawFirst = await blocksWith(3);
  try {
    withdrawFirst.tx(() => withdrawFirst.blocks.guests.removeGuest(withdrawFirst.ids[0]));
    assert.equal(withdrawFirst.tx(() => withdrawFirst.blocks.draw.runDraw()).reason, 'too-few');
    assert.deepEqual(withdrawFirst.counts(), { guests: 2, matches: 0 });
  } finally {
    await withdrawFirst.blocks.cleanup();
  }
  const drawFirst = await blocksWith(3);
  try {
    assert.equal(drawFirst.tx(() => drawFirst.blocks.draw.runDraw()).kind, 'ok');
    assert.equal(drawFirst.tx(() => drawFirst.blocks.guests.removeGuest(drawFirst.ids[0])).reason, 'drawn');
    assert.deepEqual(drawFirst.counts(), { guests: 3, matches: 3 });
  } finally {
    await drawFirst.blocks.cleanup();
  }
});

// ---- Sent together over HTTP, on fresh databases ---------------------------

async function freshApp(guestCount) {
  const app = await startTestApp();
  await createEventVia(app);
  seedGuests(app.store, Array.from({ length: guestCount }, (_, index) => ({ name: `Guest ${index}` })));
  return app;
}

const guestCount = (app) => app.store.get('SELECT COUNT(*) AS n FROM guest').n;

test(`two draw posts sent together, ${ROUNDS} times: one 303, one 409, one set of matches (NFR10.1, AC4.5.1)`, async () => {
  for (let round = 0; round < ROUNDS; round += 1) {
    const app = await freshApp(3);
    try {
      const responses = await Promise.all([postDraw(app), postDraw(app)]);
      assert.deepEqual(responses.map((response) => response.status).sort(), [303, 409], `round ${round}`);
      assert.equal(matchCount(app), 3, `round ${round}`);
    } finally {
      await app.close();
    }
  }
});

test(`a join and a draw sent together, ${ROUNDS} times: the joiner is matched or refused closed; every guest matched (NFR10.2, AC4.5.2)`, async () => {
  for (let round = 0; round < ROUNDS; round += 1) {
    const app = await freshApp(3);
    try {
      const join = postForm(`${app.mainUrl}/e/${currentEventId(app.store)}/join`, { name: 'Late', email: 'late@example.com' });
      const [joined, drawn] = await Promise.all([join, postDraw(app)]);
      assert.equal(drawn.status, 303, `round ${round}`);
      assert.ok([303, 409].includes(joined.status), `round ${round}: join ${joined.status}`);
      assert.equal(guestCount(app), joined.status === 303 ? 4 : 3, `round ${round}`);
      assert.equal(matchCount(app), guestCount(app), `round ${round}: every guest matched`);
    } finally {
      await app.close();
    }
  }
});

test(`a withdrawal and a draw sent together with 3, ${ROUNDS} times: either refused too-few with no matches, or withdrawal refused and all matched (NFR10.3)`, async () => {
  for (let round = 0; round < ROUNDS; round += 1) {
    const app = await startTestApp();
    try {
      await createEventVia(app);
      const leaver = await joinAs(app, { name: 'Leaver', email: 'leaver@example.com' });
      seedGuests(app.store, [{ name: 'Ben' }, { name: 'Cy' }]);
      const [withdrawn, drawn] = await Promise.all([postForm(`${app.mainUrl}${leaver}/withdraw`, {}), postDraw(app)]);
      if (withdrawn.status === 303) {
        assert.equal(drawn.status, 409, `round ${round}: withdraw first, draw too-few`);
        assert.equal(guestCount(app), 2);
        assert.equal(matchCount(app), 0);
      } else {
        assert.equal(withdrawn.status, 409, `round ${round}: draw first, withdraw refused`);
        assert.equal(drawn.status, 303);
        assert.equal(guestCount(app), 3);
        assert.equal(matchCount(app), 3);
      }
    } finally {
      await app.close();
    }
  }
});
