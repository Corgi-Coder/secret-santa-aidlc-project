// Smoke test: the unit-scoped command `node --test "test/u4/**/*.test.js"`
// runs, and the U4 helpers start the app, seed guests and post the draw
// (NFR12.1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { startTestApp, createEventVia, seedGuests, drawUrl, organizerUrl, matchCount, assertNoPairings } from './helpers.js';

test('the U4 helpers start the app, seed guests and name the draw address', async () => {
  const app = await startTestApp();
  try {
    await createEventVia(app);
    seedGuests(app.store, [{ name: 'Ana' }, { name: 'Ben' }]);
    assert.equal(drawUrl(app), `${organizerUrl(app)}/draw`);
    assert.equal(matchCount(app), 0);
    assert.throws(() => assertNoPairings('<li>Ana buys for Ben</li>', ['Ana', 'Ben']));
    assert.throws(() => assertNoPairings('<p>You are buying for: Ben</p>', ['Ana', 'Ben']));
    assert.doesNotThrow(() => assertNoPairings('<li>Ana</li><li>Ben</li>', ['Ana', 'Ben']));
  } finally {
    await app.close();
  }
});

test('package.json has the test:u4 script and still no dependency (NFR13.1)', () => {
  const manifest = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
  assert.equal(manifest.scripts['test:u4'], 'node --test "test/u4/**/*.test.js"');
  for (const key of ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']) {
    assert.equal(manifest[key], undefined, key);
  }
});
