// Smoke test: the unit-scoped command `node --test "test/u3/**/*.test.js"`
// runs, and the U3 helpers start the app and join a guest (NFR12.1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, createEventVia, joinAs, secretOf, entryUrl } from './helpers.js';

test('the U3 helpers start the app and join a guest through the public form', async () => {
  const app = await startTestApp();
  try {
    await createEventVia(app);
    const path = await joinAs(app, { name: 'Ana Alpha', email: 'ana@example.com' });
    assert.match(path, /^\/p\/[A-Za-z0-9_-]{22}$/);
    assert.equal(entryUrl(app, secretOf(path)), `${app.mainUrl}${path}`);
    assert.equal(app.store.get('SELECT COUNT(*) AS n FROM guest').n, 1);
  } finally {
    await app.close();
  }
});
