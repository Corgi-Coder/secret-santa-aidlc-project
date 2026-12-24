// The pure start-up lines (BR3.1, NFR11.2; observability-design.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startupLines } from '../../src/logic/startup.js';

const BASE = 'https://pc.tail1234.ts.net';

test('with an event: the organizer link and the hosting-computer address, exactly (BR3.1)', () => {
  assert.deepEqual(startupLines({ baseUrl: BASE, hostPort: 8081, organizerSecret: 'S3cr3t-organizer-abcde' }), [
    `Organizer link (keep this private): ${BASE}/o/S3cr3t-organizer-abcde`,
    'On this computer you can also open http://127.0.0.1:8081/organizer'
  ]);
});

test('the hosting-computer address names the port it is given (the bound port)', () => {
  const [, second] = startupLines({ baseUrl: BASE, hostPort: 54321, organizerSecret: 'x' });
  assert.equal(second, 'On this computer you can also open http://127.0.0.1:54321/organizer');
});

// Owner, 2026-12-23: the create address is this computer's main port, so it
// works with Funnel off.
test('with no event: one line saying none is set up and where to create one on this computer (BR3.1)', () => {
  assert.deepEqual(startupLines({ baseUrl: BASE, mainPort: 8080, hostPort: 8081, organizerSecret: null }), ['No event is set up yet. Create one at http://127.0.0.1:8080/']);
  assert.deepEqual(startupLines({ baseUrl: BASE, mainPort: 54320, hostPort: 8081, organizerSecret: undefined }), ['No event is set up yet. Create one at http://127.0.0.1:54320/']);
});

test('no line names the database, the log or any secret when there is no event (NFR11.1)', () => {
  const [line] = startupLines({ baseUrl: BASE, hostPort: 8081, organizerSecret: '' });
  assert.ok(!line.includes('/o/'));
});
