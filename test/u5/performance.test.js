// NFR6.1 for U5 (performance-design.md "Speed"): with 20 guests and 20
// questions, 20 runs each of S2, the JSON lookup, the link page and the host
// page each answer within 1 second.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, createEventVia, joinAs, seedQuestions, organizerUrl, lookupUrl, linkPageUrl, getJson, hostGet, guestIds } from './helpers.js';

const LIMIT_MS = 1000;
const RUNS = 20;

test('20 runs each of S2, the lookup, the link page and the host page answer within 1 second (NFR6.1)', async () => {
  const app = await startTestApp();
  try {
    await createEventVia(app);
    for (let index = 0; index < 20; index += 1) {
      await joinAs(app, { name: `Guest ${index}`, email: `guest${index}@example.com` });
    }
    seedQuestions(app.store, Array.from({ length: 20 }, (_, index) => ({ text: `Question ${index + 1}?`, required: false })));
    const ids = guestIds(app);
    const requests = {
      S2: () => fetch(organizerUrl(app)),
      lookup: (index) => getJson(lookupUrl(app, ids[index])),
      'link page': (index) => getJson(linkPageUrl(app, ids[index])),
      'host page': () => hostGet(app)
    };
    for (const [label, send] of Object.entries(requests)) {
      for (let index = 0; index < RUNS; index += 1) {
        const started = performance.now();
        const response = await send(index);
        if (typeof response.text === 'function') {
          await response.text();
        }
        const ms = performance.now() - started;
        assert.equal(response.status, 200, label);
        assert.ok(ms < LIMIT_MS, `${label}: ${ms} ms`);
      }
    }
  } finally {
    await app.close();
  }
});
