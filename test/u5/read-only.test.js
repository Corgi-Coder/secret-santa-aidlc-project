// S2 with the link list and the host page write nothing (NFR7.2, NFR8.1;
// reliability-design.md "Read-only"), counted at the store since WAL mode
// hides file-level changes; and the list costs two reads, never one per
// guest (NFR6.2; performance-design.md "Speed"). Revision 2: the lookups are
// gone, so S2 is what is counted.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, createEventVia, joinAs, organizerHtml, hostGet, countingStore } from './helpers.js';

// Owner request 2026-12-24 (several events): both reads are limited to the
// request's event.
const LIST_GUESTS = 'SELECT guest_id, name, email, is_organizer FROM guest WHERE (?1 IS NULL OR event_id = ?1) ORDER BY joined_at, rowid';
const LIVE_SECRETS = "SELECT subject_id, secret FROM link_secret WHERE kind = 'guest' AND (?1 IS NULL OR event_id = ?1)";

let app;
let counted;
let sql = [];
before(async () => {
  app = await startTestApp({
    wrapStore: (store) => {
      counted = countingStore(store);
      // Also note each read's statement, to count the list's own reads.
      return {
        ...counted,
        get: (text, ...params) => (sql.push(text), counted.get(text, ...params)),
        all: (text, ...params) => (sql.push(text), counted.all(text, ...params))
      };
    }
  });
  await createEventVia(app);
  for (let index = 0; index < 20; index += 1) {
    await joinAs(app, { name: `Guest ${index}`, email: `guest${index}@example.com` });
  }
});
after(async () => {
  await app.close();
});

const reset = () => {
  for (const key of Object.keys(counted.counts)) {
    counted.counts[key] = 0;
  }
  sql = [];
};
const writes = () => ({ run: counted.counts.run, inTransaction: counted.counts.inTransaction });

test('20 S2 loads make no run and no inTransaction call (NFR7.2)', async () => {
  reset();
  for (let index = 0; index < 20; index += 1) {
    const page = await organizerHtml(app);
    assert.equal(page.status, 200);
    assert.ok(page.text.includes('data-testid="guest-link-list"'));
  }
  assert.deepEqual(writes(), { run: 0, inTransaction: 0 });
});

test('20 host-page loads make no run and no inTransaction call (NFR7.2)', async () => {
  reset();
  for (let index = 0; index < 20; index += 1) {
    assert.equal((await hostGet(app)).status, 200);
  }
  assert.deepEqual(writes(), { run: 0, inTransaction: 0 });
});

test('S2 with 20 guests makes exactly two store reads for the list: the guests and the live secrets (NFR6.2)', async () => {
  reset();
  const page = await organizerHtml(app);
  assert.equal((page.text.match(/data-testid="guest-link-row"/g) ?? []).length, 20);
  assert.equal(sql.filter((text) => text === LIST_GUESTS).length, 1, 'one guest list read');
  assert.equal(sql.filter((text) => text === LIVE_SECRETS).length, 1, 'one live-secret read');
  // Owner request 2026-12-24: plus the one read that finds the secret's event.
  assert.equal(sql.filter((text) => /link_secret/.test(text) && text !== LIVE_SECRETS).length, 2, 'only the event lookup and the organizer check read link_secret besides');
  assert.ok(!sql.some((text) => /WHERE guest_id = \?|subject_id = \?/.test(text)), 'no read per guest');
});
