// NFR6.1 and NFR6.2 (performance-design.md, Measurement): 20 guests, a
// finished draw, 100 mixed requests; the 95th slowest is under 1,000 ms.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, postForm, createEventVia, currentEventId, joinVia, seedQuestions } from './helpers/index.js';

const P95_LIMIT_MS = 1000;
const DRAW_LIMIT_MS = 1000;

let app;
let organizerPath;
let eventId;
const personalPaths = [];
before(async () => {
  app = await startTestApp();
  organizerPath = await createEventVia(app);
  eventId = currentEventId(app.store);
  const questionIds = seedQuestions(
    app.store,
    Array.from({ length: 20 }, (_, index) => ({ text: `Question ${index + 1}?`, required: index % 2 === 0 }))
  );
  for (let index = 0; index < 20; index += 1) {
    const answers = Object.fromEntries(questionIds.map((id) => [`answer-${id}`, 'a'.repeat(200)]));
    const welcome = await joinVia(app, eventId, { name: `Guest ${index}`, email: `guest${index}@example.com`, ...answers });
    personalPaths.push(welcome.replace(/\/welcome$/, ''));
  }
});
after(async () => {
  await app.close();
});

test('the draw for 20 people completes within 1 second (NFR6.2)', async () => {
  const started = performance.now();
  const response = await postForm(`${app.mainUrl}${organizerPath}/draw`, {});
  const elapsed = performance.now() - started;
  assert.equal(response.status, 303);
  assert.ok(elapsed < DRAW_LIMIT_MS, `draw took ${elapsed} ms`);
});

test('95% of 100 mixed requests answer within 1 second (NFR6.1)', async () => {
  const durations = [];
  for (let index = 0; index < 100; index += 1) {
    const kind = index % 4;
    const started = performance.now();
    let response;
    if (kind === 0) {
      response = await fetch(`${app.mainUrl}${organizerPath}`);
    } else if (kind === 1) {
      response = await fetch(`${app.mainUrl}/e/${eventId}`);
    } else if (kind === 2) {
      response = await fetch(`${app.mainUrl}${personalPaths[index % 20]}`);
    } else {
      response = await postForm(`${app.mainUrl}/e/${eventId}/join`, { name: 'Late', email: 'late@example.com' });
    }
    await response.arrayBuffer();
    durations.push(performance.now() - started);
    assert.ok([200, 409].includes(response.status), `status ${response.status}`);
  }
  durations.sort((a, b) => a - b);
  const p95 = durations[94];
  assert.ok(p95 < P95_LIMIT_MS, `p95 was ${p95} ms`);
});
