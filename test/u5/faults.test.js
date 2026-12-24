// Faults on S2's link list and on the host page (NFR11.3;
// observability-design.md "Faults"): one error-log line with *** for any
// secret, and the fault page with status 500. Revision 2: the list's
// live-secret read replaces the lookups as the S2 fault point.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, createEventVia, joinAs, organizerHtml, hostGet, organizerPath, secretOf } from './helpers.js';

const LIVE_SECRETS = "SELECT subject_id, secret FROM link_secret WHERE kind = 'guest' AND (?1 IS NULL OR event_id = ?1)"; // owner request 2026-12-24: scoped
const fault = { on: null };

// `all` throws for the live-secret read (S2), `get` for the event read (host
// page), while fault.on names it. The message holds a marker that must never
// reach the log.
function faultyStore(store) {
  return {
    ...store,
    all(sql, ...params) {
      if (fault.on === 'secrets' && sql === LIVE_SECRETS) {
        throw new Error('injected fault MARKER-ana@example.com');
      }
      return store.all(sql, ...params);
    },
    get(sql, ...params) {
      if (fault.on === 'event' && sql === 'SELECT * FROM event WHERE (?1 IS NULL OR event_id = ?1) ORDER BY rowid LIMIT 1') { // owner request 2026-12-24: scoped
        throw new Error('injected fault MARKER-event');
      }
      return store.get(sql, ...params);
    }
  };
}

let app;
let ana;
beforeEach(async () => {
  fault.on = null;
  app = await startTestApp({ wrapStore: faultyStore });
  await createEventVia(app);
  ana = await joinAs(app, { name: 'Ana', email: 'ana@example.com' });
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

test('a fault in the link list\'s read logs one line with *** and answers the fault page with 500 (NFR11.3)', async () => {
  fault.on = 'secrets';
  const response = await organizerHtml(app);
  assert.equal(response.status, 500);
  assert.ok(response.text.includes('Something went wrong. Try again.'));
  assert.ok(!response.text.includes('Lost a link?'), 'no half-built S2');
  const organizerSecret = organizerPath(app.store).split('/')[2];
  const line = await expectOneLine([organizerSecret, secretOf(ana)]);
  assert.ok(line.includes('\tGET\t/o/***\t'), line);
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

test('after a fault clears, S2 shows the list again (recoverable)', async () => {
  fault.on = 'secrets';
  assert.equal((await organizerHtml(app)).status, 500);
  fault.on = null;
  const page = await organizerHtml(app);
  assert.equal(page.status, 200);
  assert.ok(page.text.includes(`/p/${secretOf(ana)}`));
});
