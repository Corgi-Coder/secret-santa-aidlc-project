// Smoke test: the unit-scoped command `node --test "test/u5/**/*.test.js"`
// runs, and the U5 helpers start the app, reach both listeners, fetch S2 as
// a browser does and count store calls (NFR12.1, NFR13.1). Revision 2: the
// lookup-address helpers are gone with the lookups (BR1.2).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as helpers from './helpers.js';

const { startTestApp, createEventVia, joinAs, hostGet, organizerHtml, guestIds, liveSecretOf, secretOf, countingStore } = helpers;

test('the U5 helpers read guest ids and secrets, fetch S2 and reach the host port', async () => {
  const app = await startTestApp();
  try {
    await createEventVia(app);
    const ana = await joinAs(app, { name: 'Ana', email: 'ana@example.com' });
    const [anaId] = guestIds(app);
    assert.equal(liveSecretOf(app, anaId), secretOf(ana));
    assert.equal(liveSecretOf(app, 'nobody'), null);
    const page = await organizerHtml(app);
    assert.equal(page.status, 200);
    assert.match(page.text, /Lost a link\?/);
    assert.equal(page.headers.get('cache-control'), 'no-store');
    const response = await hostGet(app, '/nothing');
    assert.equal(response.status, 404);
  } finally {
    await app.close();
  }
});

test('the lookup-address helpers are removed with the lookups (BR1.2)', () => {
  assert.equal(helpers.lookupUrl, undefined);
  assert.equal(helpers.linkPageUrl, undefined);
});

test('countingStore counts run, inTransaction, get and all calls and passes them on', async () => {
  let counted;
  const app = await startTestApp({ wrapStore: (store) => (counted = countingStore(store)) });
  try {
    await createEventVia(app);
    assert.equal(counted.counts.inTransaction, 1);
    assert.ok(counted.counts.run >= 2);
    assert.equal(app.store.get('SELECT COUNT(*) AS n FROM event').n, 1);
    const before = { get: counted.counts.get, all: counted.counts.all };
    await organizerHtml(app);
    assert.ok(counted.counts.get > before.get, 'S2 reads with get');
    assert.ok(counted.counts.all > before.all, 'S2 reads with all');
  } finally {
    await app.close();
  }
});

test('package.json has the test:u5 script and still no dependency (NFR13.1)', () => {
  const manifest = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
  assert.equal(manifest.scripts['test:u5'], 'node --test "test/u5/**/*.test.js"');
  for (const key of ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']) {
    assert.equal(manifest[key], undefined, key);
  }
});
