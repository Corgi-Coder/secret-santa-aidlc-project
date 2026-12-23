// Faults on the lookups and the host page (NFR11.3; observability-design.md
// "Faults"): one error-log line with *** for any secret, and the fault page
// with status 500.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, createEventVia, joinAs, lookupUrl, linkPageUrl, getJson, hostGet, guestIds, organizerPath, secretOf } from './helpers.js';

const fault = { on: null };

// `get` throws for the guest read (lookups) or the event read (host page)
// while fault.on names it. The message holds a marker that must never reach
// the log.
function faultyStore(store) {
  return {
    ...store,
    get(sql, ...params) {
      if (fault.on === 'guest' && sql === 'SELECT * FROM guest WHERE guest_id = ?') {
        throw new Error('injected fault MARKER-ana@example.com');
      }
      if (fault.on === 'event' && sql === 'SELECT * FROM event') {
        throw new Error('injected fault MARKER-event');
      }
      return store.get(sql, ...params);
    }
  };
}

let app;
let ana;
let anaId;
beforeEach(async () => {
  fault.on = null;
  app = await startTestApp({ wrapStore: faultyStore });
  await createEventVia(app);
  ana = await joinAs(app, { name: 'Ana', email: 'ana@example.com' });
  anaId = guestIds(app)[0];
});
afterEach(async () => {
  await app.close();
});

async function expectOneLine(secrets) {
  const lines = (await app.readLog()).trim().split('\n');
  assert.equal(lines.length, 1, 'exactly one error-log line');
  const [line] = lines;
  assert.ok(!line.includes('MARKER'), 'no error message text');
  for (const secret of secrets) {
    assert.ok(!line.includes(secret), 'no secret');
  }
  return line;
}

test('a fault in the JSON lookup logs one line with *** and answers the fault page with 500 (NFR11.3)', async () => {
  fault.on = 'guest';
  const response = await getJson(lookupUrl(app, anaId));
  assert.equal(response.status, 500);
  assert.ok((await response.text()).includes('Something went wrong. Try again.'));
  const organizerSecret = organizerPath(app.store).split('/')[2];
  const line = await expectOneLine([organizerSecret, secretOf(ana)]);
  assert.ok(line.includes('/o/***/guests/'), line);
});

test('a fault in the no-script link page logs one line with *** and no query, and answers 500 (NFR11.3)', async () => {
  fault.on = 'guest';
  const response = await getJson(linkPageUrl(app, anaId));
  assert.equal(response.status, 500);
  assert.ok((await response.text()).includes('Something went wrong. Try again.'));
  const organizerSecret = organizerPath(app.store).split('/')[2];
  const line = await expectOneLine([organizerSecret, secretOf(ana)]);
  assert.ok(line.includes('\t/o/***/link\t'), line);
  assert.ok(!line.includes(anaId), 'the query string is dropped');
});

test('a fault in the host page logs one line and answers the fault page with 500 (NFR11.3)', async () => {
  fault.on = 'event';
  const response = await hostGet(app);
  assert.equal(response.status, 500);
  assert.ok(response.body.includes('Something went wrong. Try again.'));
  const organizerSecret = organizerPath(app.store).split('/')[2];
  const line = await expectOneLine([organizerSecret]);
  assert.ok(line.includes('\tGET\t/organizer\t'), line);
});

test('after a fault clears, the lookup answers again (recoverable)', async () => {
  fault.on = 'guest';
  assert.equal((await getJson(lookupUrl(app, anaId))).status, 500);
  fault.on = null;
  assert.equal((await getJson(lookupUrl(app, anaId))).status, 200);
});
