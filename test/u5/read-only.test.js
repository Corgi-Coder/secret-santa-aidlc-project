// The lookups and the host page write nothing (NFR7.2, NFR8.1;
// reliability-design.md "Read-only"): counted at the store, since WAL mode
// hides file-level changes.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, createEventVia, joinAs, lookupUrl, linkPageUrl, getJson, hostGet, guestIds, countingStore } from './helpers.js';

let app;
let counted;
before(async () => {
  app = await startTestApp({ wrapStore: (store) => (counted = countingStore(store)) });
  await createEventVia(app);
  for (const name of ['Ana', 'Ben', 'Cy']) {
    await joinAs(app, { name, email: `${name.toLowerCase()}@example.com` });
  }
});
after(async () => {
  await app.close();
});

const reset = () => {
  counted.counts.run = 0;
  counted.counts.inTransaction = 0;
};

test('10 JSON lookups make no run and no inTransaction call (NFR7.2)', async () => {
  reset();
  const ids = guestIds(app);
  for (let index = 0; index < 10; index += 1) {
    assert.equal((await getJson(lookupUrl(app, ids[index % ids.length]))).status, 200);
  }
  assert.deepEqual(counted.counts, { run: 0, inTransaction: 0 });
});

test('10 no-script link pages make no run and no inTransaction call (NFR7.2)', async () => {
  reset();
  const ids = guestIds(app);
  for (let index = 0; index < 10; index += 1) {
    assert.equal((await getJson(linkPageUrl(app, ids[index % ids.length]))).status, 200);
  }
  assert.equal((await getJson(linkPageUrl(app, 'missing'))).status, 404, 'a miss writes nothing either');
  assert.deepEqual(counted.counts, { run: 0, inTransaction: 0 });
});

test('10 host-page loads make no run and no inTransaction call (NFR7.2)', async () => {
  reset();
  for (let index = 0; index < 10; index += 1) {
    assert.equal((await hostGet(app)).status, 200);
  }
  assert.deepEqual(counted.counts, { run: 0, inTransaction: 0 });
});
