// NFR6.1 for U4 (performance-design.md): with 20 guests and 20 questions,
// 100 S2 loads (with the missing-answers count) and 100 confirmation-page
// loads answer within 1 second at the 95th percentile, and 20 draws on fresh
// databases each answer within 1 second.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { startTestApp, createEventVia, seedGuests, seedQuestions, organizerUrl, drawUrl, postDraw, matchCount } from './helpers.js';

const LIMIT_MS = 1000;
const RUNS = 100;
const DRAWS = 20;

const p95 = (durations) => [...durations].sort((a, b) => a - b)[Math.ceil(durations.length * 0.95) - 1];

// 20 guests and 20 questions, half required; every other guest leaves the
// last required question unanswered, so the count has work to do.
async function seededApp() {
  const app = await startTestApp();
  await createEventVia(app);
  const questionIds = seedQuestions(app.store, Array.from({ length: 20 }, (_, index) => ({ text: `Question ${index + 1}?`, required: index % 2 === 0 })));
  const guestIds = seedGuests(app.store, Array.from({ length: 20 }, (_, index) => ({ name: `Guest ${index}` })));
  guestIds.forEach((guestId, guestIndex) => {
    questionIds.forEach((questionId, questionIndex) => {
      const text = guestIndex % 2 === 1 && questionIndex === 18 ? '' : 'a'.repeat(200);
      app.store.run('INSERT INTO answer (answer_id, guest_id, question_id, text) VALUES (?, ?, ?, ?)', randomBytes(16).toString('base64url'), guestId, questionId, text);
    });
  });
  return app;
}

async function timedLoad(url) {
  const started = performance.now();
  const response = await fetch(url);
  const page = await response.text();
  assert.equal(response.status, 200);
  return { ms: performance.now() - started, page };
}

test('95% of 100 S2 loads and 100 confirmation-page loads answer within 1 second (NFR6.1)', async () => {
  const app = await seededApp();
  try {
    for (const [label, url] of [['S2', organizerUrl(app)], ['confirmation page', drawUrl(app)]]) {
      const durations = [];
      for (let index = 0; index < RUNS; index += 1) {
        const { ms, page } = await timedLoad(url);
        assert.ok(page.includes('10 people haven&#39;t answered every required question.'), label);
        durations.push(ms);
      }
      assert.ok(p95(durations) < LIMIT_MS, `${label}: p95 was ${p95(durations)} ms`);
    }
  } finally {
    await app.close();
  }
});

test('20 draws of 20 people on fresh databases each answer within 1 second (NFR6.1)', async () => {
  for (let index = 0; index < DRAWS; index += 1) {
    const app = await seededApp();
    try {
      const started = performance.now();
      const response = await postDraw(app);
      await response.arrayBuffer();
      const ms = performance.now() - started;
      assert.equal(response.status, 303);
      assert.equal(matchCount(app), 20);
      assert.ok(ms < LIMIT_MS, `draw ${index} took ${ms} ms`);
    } finally {
      await app.close();
    }
  }
});
