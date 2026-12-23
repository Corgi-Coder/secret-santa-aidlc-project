// A lookup at the same moment as a withdrawal or a draw (NFR10.1, NFR10.2;
// scalability-design.md Pattern 5): the two reads run in one turn, so the
// answer is wholly before or wholly after the other change.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, createEventVia, joinAs, postForm, postDraw, lookupUrl, getJson, guestIds, TEST_BASE_URL } from './helpers.js';

const ROUNDS = 20;

test('a withdrawal and a lookup sent together, 20 times: the answered link, if any, resolves to removed (NFR10.1)', async () => {
  const outcomes = { found: 0, notFound: 0 };
  for (let round = 0; round < ROUNDS; round += 1) {
    const app = await startTestApp();
    try {
      await createEventVia(app);
      const ana = await joinAs(app, { name: 'Ana', email: 'ana@example.com' });
      const [anaId] = guestIds(app);
      const [withdrawn, lookup] = await Promise.all([postForm(`${app.mainUrl}${ana}/withdraw`, {}), getJson(lookupUrl(app, anaId))]);
      assert.equal(withdrawn.status, 303);
      if (lookup.status === 200) {
        outcomes.found += 1;
        const { link } = await lookup.json();
        assert.equal(link, `${TEST_BASE_URL}${ana}`, 'the live link at that moment');
        const secret = link.split('/p/')[1];
        assert.equal(app.store.get('SELECT kind FROM link_secret WHERE secret = ?', secret).kind, 'removed');
      } else {
        outcomes.notFound += 1;
        assert.equal(lookup.status, 404);
        assert.deepEqual(await lookup.json(), { error: 'not-found' });
      }
    } finally {
      await app.close();
    }
  }
  assert.equal(outcomes.found + outcomes.notFound, ROUNDS);
});

test('a draw and a lookup sent together, 20 times, answer the same link (NFR10.2)', async () => {
  for (let round = 0; round < ROUNDS; round += 1) {
    const app = await startTestApp();
    try {
      await createEventVia(app);
      const paths = [];
      for (const name of ['Ana', 'Ben', 'Cy']) {
        paths.push(await joinAs(app, { name, email: `${name.toLowerCase()}@example.com` }));
      }
      const [anaId] = guestIds(app);
      const [drawn, lookup] = await Promise.all([postDraw(app), getJson(lookupUrl(app, anaId))]);
      assert.equal(drawn.status, 303);
      assert.equal(lookup.status, 200);
      assert.equal((await lookup.json()).link, `${TEST_BASE_URL}${paths[0]}`);
    } finally {
      await app.close();
    }
  }
});
