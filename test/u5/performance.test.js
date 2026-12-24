// NFR6.1 for U5 (performance-design.md "Speed"). Revision 2: with 20 guests
// and 20 questions, 20 runs each of S2 (now holding the 20-row link list)
// and the host page each answer within 1 second.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, createEventVia, joinAs, seedQuestions, organizerHtml, hostGet } from './helpers.js';

const LIMIT_MS = 1000;
const RUNS = 20;

test('20 runs each of S2 with the link list and of the host page answer within 1 second (NFR6.1)', async () => {
  const app = await startTestApp();
  try {
    await createEventVia(app);
    for (let index = 0; index < 20; index += 1) {
      await joinAs(app, { name: `Guest ${index}`, email: `guest${index}@example.com` });
    }
    seedQuestions(app.store, Array.from({ length: 20 }, (_, index) => ({ text: `Question ${index + 1}?`, required: false })));
    const requests = {
      S2: async () => {
        const page = await organizerHtml(app);
        assert.equal((page.text.match(/data-testid="guest-link-row"/g) ?? []).length, 20, 'all 20 rows');
        return page;
      },
      'host page': () => hostGet(app)
    };
    for (const [label, send] of Object.entries(requests)) {
      for (let index = 0; index < RUNS; index += 1) {
        const started = performance.now();
        const response = await send();
        const ms = performance.now() - started;
        assert.equal(response.status, 200, label);
        assert.ok(ms < LIMIT_MS, `${label}: ${ms} ms`);
      }
    }
  } finally {
    await app.close();
  }
});
