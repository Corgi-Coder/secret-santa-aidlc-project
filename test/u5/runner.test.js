// Smoke test: the unit-scoped command `node --test "test/u5/**/*.test.js"`
// runs, and the U5 helpers start the app, reach both listeners and count
// writes (NFR12.1, NFR13.1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  startTestApp,
  createEventVia,
  joinAs,
  hostGet,
  lookupUrl,
  linkPageUrl,
  organizerUrl,
  guestIds,
  liveSecretOf,
  secretOf,
  countingStore
} from './helpers.js';

test('the U5 helpers name the lookup addresses, read guest ids and secrets, and reach the host port', async () => {
  const app = await startTestApp();
  try {
    await createEventVia(app);
    const ana = await joinAs(app, { name: 'Ana', email: 'ana@example.com' });
    const [anaId] = guestIds(app);
    assert.equal(liveSecretOf(app, anaId), secretOf(ana));
    assert.equal(liveSecretOf(app, 'nobody'), null);
    assert.equal(lookupUrl(app, anaId), `${organizerUrl(app)}/guests/${anaId}/link`);
    assert.equal(linkPageUrl(app, 'a b'), `${organizerUrl(app)}/link?guest=a%20b`);
    const response = await hostGet(app, '/nothing');
    assert.equal(response.status, 404);
  } finally {
    await app.close();
  }
});

test('countingStore counts run and inTransaction calls and passes them on', async () => {
  let counted;
  const app = await startTestApp({ wrapStore: (store) => (counted = countingStore(store)) });
  try {
    await createEventVia(app);
    assert.equal(counted.counts.inTransaction, 1);
    assert.ok(counted.counts.run >= 2);
    assert.equal(app.store.get('SELECT COUNT(*) AS n FROM event').n, 1);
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
