// NFR6.1 for U3 (performance-design.md): with 19 guests and 20 questions,
// 100 of each of S3 loads, S5 loads, field saves, "Save changes" posts,
// joins and withdrawals; the 95th percentile of each is under 1 second.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, createEventVia, currentEventId, seedQuestions, joinAs, postForm, saveJson } from './helpers.js';

const P95_LIMIT_MS = 1000;
const RUNS = 100;

let app;
let eventId;
let questionIds;
let paths;
let answers;
before(async () => {
  app = await startTestApp();
  await createEventVia(app);
  eventId = currentEventId(app.store);
  questionIds = seedQuestions(app.store, Array.from({ length: 20 }, (_, index) => ({ text: `Question ${index + 1}?`, required: index % 2 === 0 })));
  answers = Object.fromEntries(questionIds.map((id) => [id, 'a'.repeat(200)]));
  paths = [];
  for (let index = 0; index < 19; index += 1) {
    paths.push(await joinAs(app, { name: `Guest ${index}`, email: `guest${index}@example.com`, answers }));
  }
});
after(async () => {
  await app.close();
});

const p95 = (durations) => [...durations].sort((a, b) => a - b)[Math.ceil(durations.length * 0.95) - 1];

async function timed(request, expected) {
  const started = performance.now();
  const response = await request();
  await response.arrayBuffer();
  assert.equal(response.status, expected);
  return { ms: performance.now() - started, response };
}

async function measure(label, request, expected) {
  const durations = [];
  for (let index = 0; index < RUNS; index += 1) {
    durations.push((await timed(() => request(index), expected)).ms);
  }
  assert.ok(p95(durations) < P95_LIMIT_MS, `${label}: p95 was ${p95(durations)} ms`);
}

test('95% of 100 S3 loads and 100 S5 loads answer within 1 second (NFR6.1)', async () => {
  await measure('S3', () => fetch(`${app.mainUrl}/e/${eventId}`), 200);
  await measure('S5', (index) => fetch(`${app.mainUrl}${paths[index % paths.length]}`), 200);
});

test('95% of 100 field saves and 100 "Save changes" posts answer within 1 second (NFR6.1)', async () => {
  await measure('field save', (index) => saveJson(`${app.mainUrl}${paths[index % paths.length]}/fields/answer-${questionIds[index % 20]}`, 'PATCH', { value: `answer ${index}` }), 200);
  const form = Object.fromEntries(questionIds.map((id) => [`answer-${id}`, 'b'.repeat(200)]));
  await measure('Save changes', (index) => postForm(`${app.mainUrl}${paths[index % paths.length]}`, { name: `Guest ${index % paths.length}`, ...form }), 200);
});

test('95% of 100 joins and 100 withdrawals answer within 1 second (NFR6.1)', async () => {
  const joinTimes = [];
  const withdrawTimes = [];
  const form = Object.fromEntries(questionIds.map((id) => [`answer-${id}`, 'c'.repeat(200)]));
  for (let index = 0; index < RUNS; index += 1) {
    const joined = await timed(() => postForm(`${app.mainUrl}/e/${eventId}/join`, { name: `Visitor ${index}`, email: `visitor${index}@example.com`, ...form }), 303);
    joinTimes.push(joined.ms);
    const path = joined.response.headers.get('location').replace(/\/welcome$/, '');
    withdrawTimes.push((await timed(() => postForm(`${app.mainUrl}${path}/withdraw`, {}), 303)).ms);
  }
  assert.ok(p95(joinTimes) < P95_LIMIT_MS, `joins: p95 was ${p95(joinTimes)} ms`);
  assert.ok(p95(withdrawTimes) < P95_LIMIT_MS, `withdrawals: p95 was ${p95(withdrawTimes)} ms`);
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM guest').n, 19);
});
