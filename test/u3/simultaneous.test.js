// Simultaneous requests (BR4.1; NFR10.1-NFR10.4, NFR6.3): requests sent
// together act as if one ran after the other.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, createEventVia, currentEventId, seedGuests, joinAs, postForm, saveJson, decode } from './helpers.js';

const SIMULTANEOUS_LIMIT_MS = 5000; // NFR6.3

let app;
let organizerPath;
let eventId;
beforeEach(async () => {
  app = await startTestApp();
  organizerPath = await createEventVia(app, { name: 'Office Party 2026' });
  eventId = currentEventId(app.store);
});
afterEach(async () => {
  await app.close();
});

const count = () => app.store.get('SELECT COUNT(*) AS n FROM guest').n;
const join = (name, email) => postForm(`${app.mainUrl}/e/${eventId}/join`, { name, email });
const statuses = (responses) => responses.map((response) => response.status).sort();

test('two joins at once with 19 joined: one added, one refused full; 20 guests (NFR10.1)', async () => {
  seedGuests(app.store, Array.from({ length: 19 }, (_, index) => ({ name: `Guest ${index}` })));
  const responses = await Promise.all([join('Amy', 'amy@example.com'), join('Bob', 'bob@example.com')]);
  assert.deepEqual(statuses(responses), [303, 409]);
  const refused = responses.find((response) => response.status === 409);
  assert.ok(decode(await refused.text()).includes('This event is full (20 people).'));
  assert.equal(count(), 20);
});

test('two joins at once with the same email in another case: one guest, the other email-taken (NFR10.2)', async () => {
  const responses = await Promise.all([join('Amy', 'amy@example.com'), join('Amy Too', ' AMY@example.com ')]);
  assert.deepEqual(statuses(responses), [303, 409]);
  assert.equal(count(), 1);
});

test('two guests saving the same new email at once: one saved, the other email-taken (NFR10.2)', async () => {
  const amy = await joinAs(app, { name: 'Amy', email: 'amy@example.com' });
  const bob = await joinAs(app, { name: 'Bob', email: 'bob@example.com' });
  const responses = await Promise.all([
    saveJson(`${app.mainUrl}${amy}/fields/email`, 'PATCH', { value: 'same@example.com' }),
    saveJson(`${app.mainUrl}${bob}/fields/email`, 'PATCH', { value: 'Same@Example.com' })
  ]);
  assert.deepEqual(statuses(responses), [200, 409]);
  assert.equal((await responses.find((response) => response.status === 409).json()).reason, 'email-taken');
  assert.equal(app.store.get("SELECT COUNT(*) AS n FROM guest WHERE email_key = 'same@example.com'").n, 1);
});

test('a save racing the draw is saved before it or refused after it; S6 matches the stored entry (NFR10.3)', async () => {
  const amy = await joinAs(app, { name: 'Amy', email: 'amy@example.com' });
  const bob = await joinAs(app, { name: 'Bob', email: 'bob@example.com' });
  const cy = await joinAs(app, { name: 'Cy', email: 'cy@example.com' }); // U4 BR1.1: at least 3
  for (let round = 0; round < 5; round += 1) {
    if (round > 0) {
      // A fresh open event with the same two guests for each round.
      app.store.inTransaction(() => {
        app.store.run('DELETE FROM "match"');
        app.store.run("UPDATE event SET status = 'open'");
      });
    }
    const name = `Amy round ${round}`;
    const [save, drawn] = await Promise.all([
      saveJson(`${app.mainUrl}${amy}/fields/name`, 'PATCH', { value: name }),
      postForm(`${app.mainUrl}${organizerPath}/draw`, {})
    ]);
    assert.equal(drawn.status, 303);
    assert.ok([200, 409].includes(save.status), `round ${round}: ${save.status}`);
    if (save.status === 409) {
      assert.equal((await save.json()).reason, 'drawn');
    }
    const storedName = app.store.get("SELECT name FROM guest WHERE email_key = 'amy@example.com'").name;
    assert.equal(storedName === name, save.status === 200, `round ${round}`);
    // Amy's giver is Bob or Cy; their S6 shows the stored name.
    const pages = [decode(await (await fetch(`${app.mainUrl}${bob}`)).text()), decode(await (await fetch(`${app.mainUrl}${cy}`)).text())];
    assert.ok(pages.some((page) => page.includes(`You are buying for: ${storedName}<`)), `round ${round}: S6 shows the stored name`);
  }
});

test('20 guests each saving one field at the same moment all finish within 5 seconds (NFR6.3)', async () => {
  const paths = [];
  for (let index = 0; index < 20; index += 1) {
    paths.push(await joinAs(app, { name: `Guest ${index}`, email: `guest${index}@example.com` }));
  }
  const started = performance.now();
  const responses = await Promise.all(paths.map((path, index) => saveJson(`${app.mainUrl}${path}/fields/name`, 'PATCH', { value: `Renamed ${index}` })));
  const elapsed = performance.now() - started;
  assert.deepEqual([...new Set(responses.map((response) => response.status))], [200]);
  assert.ok(elapsed < SIMULTANEOUS_LIMIT_MS, `took ${elapsed} ms`);
  assert.equal(app.store.get("SELECT COUNT(*) AS n FROM guest WHERE name LIKE 'Renamed %'").n, 20);
});
