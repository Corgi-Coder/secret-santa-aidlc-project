// Smoke test: the unit-scoped command finds and runs U2's tests, and the
// helpers start the app with an empty backup folder (NFR12.1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { startTestApp, movableClock } from './helpers.js';

test('the U2 runner is wired and the test app starts with its own backup folder', async () => {
  const app = await startTestApp();
  try {
    assert.equal((await fetch(`${app.mainUrl}/`)).status, 200);
    assert.ok(existsSync(app.settings.backupDir));
    assert.deepEqual(readdirSync(app.settings.backupDir), []);
  } finally {
    await app.close();
  }
});

test('the movable clock answers ISO times and moves forward', () => {
  const clock = movableClock('2026-12-20T10:00:00.000Z');
  assert.equal(clock.now(), '2026-12-20T10:00:00.000Z');
  clock.advance(60 * 1000);
  assert.equal(clock.now(), '2026-12-20T10:01:00.000Z');
});
