// NFR6.1 and NFR6.2 for U2 (performance-design.md, Measurement): 20 guests
// and 20 questions; 100 S2 loads and 100 saves under 1 second at the 95th
// percentile; the full delete with three backup copies under 5 seconds.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { readdirSync } from 'node:fs';
import { startTestApp, createEventVia, currentEventId, joinVia, saveJson, seedQuestions } from './helpers.js';

const P95_LIMIT_MS = 1000;
const DELETE_LIMIT_MS = 5000;

let app;
let organizerPath;
let questionIds;
before(async () => {
  app = await startTestApp();
  organizerPath = await createEventVia(app);
  const eventId = currentEventId(app.store);
  questionIds = seedQuestions(app.store, Array.from({ length: 20 }, (_, index) => ({ text: `Question ${index + 1}?`, required: index % 2 === 0 })));
  for (let index = 0; index < 20; index += 1) {
    const answers = Object.fromEntries(questionIds.map((id) => [`answer-${id}`, 'a'.repeat(200)]));
    await joinVia(app, eventId, { name: `Guest ${index}`, email: `guest${index}@example.com`, ...answers });
  }
});
after(async () => {
  await app.close();
});

const p95 = (durations) => [...durations].sort((a, b) => a - b)[Math.ceil(durations.length * 0.95) - 1];

async function timed(request) {
  const started = performance.now();
  const response = await request();
  await response.arrayBuffer();
  return { ms: performance.now() - started, status: response.status };
}

test('95% of 100 S2 loads answer within 1 second (NFR6.1)', async () => {
  const durations = [];
  for (let index = 0; index < 100; index += 1) {
    const { ms, status } = await timed(() => fetch(`${app.mainUrl}${organizerPath}`));
    assert.equal(status, 200);
    durations.push(ms);
  }
  assert.ok(p95(durations) < P95_LIMIT_MS, `p95 was ${p95(durations)} ms`);
});

test('95% of 100 saves answer within 1 second (NFR6.1)', async () => {
  const base = `${app.mainUrl}${organizerPath}`;
  const saves = [
    (index) => saveJson(`${base}/expectations`, 'PATCH', { value: `Spend about $${index}.` }),
    (index) => saveJson(`${base}/questions/${questionIds[index % 20]}`, 'PATCH', { text: `Question ${index}?` }),
    (index) => saveJson(`${base}/questions/${questionIds[index % 20]}`, 'PATCH', { required: index % 2 === 0 }),
    (index) => saveJson(`${base}/take-part`, 'PUT', { takingPart: index % 2 === 0 })
  ];
  const durations = [];
  for (let index = 0; index < 100; index += 1) {
    const { ms, status } = await timed(() => saves[index % saves.length](index));
    assert.equal(status, 200);
    durations.push(ms);
  }
  assert.ok(p95(durations) < P95_LIMIT_MS, `p95 was ${p95(durations)} ms`);
});

test('the full delete with three backup copies finishes within 5 seconds (NFR6.2)', async () => {
  for (const name of ['santa-20261220-101010.db', 'santa-20261221-101010.db', 'santa-20261222-101010.db']) {
    const copy = new DatabaseSync(join(app.settings.backupDir, name));
    copy.exec('CREATE TABLE copy (x TEXT)');
    copy.close();
  }
  const { ms, status } = await timed(() =>
    fetch(`${app.mainUrl}${organizerPath}/delete`, {
      method: 'POST',
      redirect: 'manual',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: ''
    })
  );
  assert.equal(status, 303);
  assert.ok(ms < DELETE_LIMIT_MS, `delete took ${ms} ms`);
  assert.deepEqual(readdirSync(app.settings.backupDir), []);
});
