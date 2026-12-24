// WF7 Unknown link (US6.4, BR2.2, BR2.3, NFR2.2): one byte-identical S7a.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, createEventVia, currentEventId, joinVia, rawRequest } from './helpers/index.js';

let app;
let reference;
before(async () => {
  app = await startTestApp();
  // Captured before any event exists, so it must not depend on the event.
  reference = await rawRequest(app.mainUrl, { path: '/nothing-here' });
});
after(async () => {
  await app.close();
});

test('S7a says the link was not found and names no link kind', () => {
  assert.equal(reference.status, 404);
  assert.ok(reference.body.includes("We couldn&#39;t find that link.") || reference.body.includes("We couldn't find that link."));
  assert.ok(reference.body.includes('Check it was copied in full, or ask the organizer.'));
  assert.ok(!/organizer link|personal link|event link/i.test(reference.body));
});

test('/e/ before any event exists is the same S7a', async () => {
  const response = await rawRequest(app.mainUrl, { path: '/e/abc' });
  assert.equal(response.status, 404);
  assert.equal(response.body, reference.body);
});

test('unknown, mistyped, wrong-kind and unlisted addresses all answer the identical S7a (BR2.3)', async () => {
  const organizerPath = await createEventVia(app);
  const eventId = currentEventId(app.store);
  const personalPath = (await joinVia(app, eventId, { name: 'Ana Alpha', email: 'ana@example.com' })).replace(/\/welcome$/, '');
  const organizerSecret = organizerPath.slice(3);
  const personalSecret = personalPath.slice(3);
  const cases = [
    { path: `/o/${personalSecret}` },
    { path: `/p/${organizerSecret}` },
    { path: `/o/${organizerSecret.slice(0, -1)}` },
    { path: `/p/${personalSecret}x` },
    { path: '/o/' },
    { path: '/p/' },
    { path: `/e/${eventId.slice(1)}` },
    { path: `/e/${organizerSecret}` },
    { path: '/e/' },
    { path: `/o/${organizerSecret}/extra` },
    { path: `/p/${organizerSecret}/welcome` },
    { path: '/organizer' },
    { path: '/events' },
    { path: '/admin.php' },
    { method: 'POST', path: '/o/unknown/draw' },
    { method: 'POST', path: `/e/${eventId}x/join`, headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'name=A' },
    { method: 'DELETE', path: `/o/${organizerSecret}` }
  ];
  for (const request of cases) {
    const response = await rawRequest(app.mainUrl, request);
    assert.equal(response.status, 404, `${request.method ?? 'GET'} ${request.path}`);
    assert.equal(response.body, reference.body, `${request.method ?? 'GET'} ${request.path} differs`);
  }
});
