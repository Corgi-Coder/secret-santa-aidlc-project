// S2 at the same moment as a withdrawal or a draw (NFR10.1, NFR10.2;
// scalability-design.md Pattern 5). Revision 2: the list's two reads run in
// one synchronous turn, so S2 is wholly before or wholly after the other
// change: a guest shows with their live link or not at all, never with a
// removed secret, and the draw bar is one whole state.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, createEventVia, joinAs, postForm, postDraw, organizerHtml, guestIds, secretOf, decode, TEST_BASE_URL } from './helpers.js';

const ROUNDS = 20;

const rowFor = (page, guestId) => page.match(new RegExp(`<li class="question-row guest-link-row" data-guest-id="${guestId}"[\\s\\S]*?</li>`))?.[0] ?? null;
const listOf = (page) => page.match(/<ol class="question-list guest-link-list"[\s\S]*?<\/ol>/)?.[0] ?? '';
const drawState = (page) => page.match(/data-draw-state="([^"]+)"/)?.[1];

test('a withdrawal and an S2 load sent together, 20 times: the guest has a live link or no row, never a removed secret (NFR10.1)', async () => {
  const outcomes = { listed: 0, gone: 0 };
  for (let round = 0; round < ROUNDS; round += 1) {
    const app = await startTestApp();
    try {
      await createEventVia(app);
      await joinAs(app, { name: 'Ben', email: 'ben@example.com' });
      const ana = await joinAs(app, { name: 'Ana', email: 'ana@example.com' });
      const anaId = guestIds(app)[1];
      const [withdrawn, s2] = await Promise.all([postForm(`${app.mainUrl}${ana}/withdraw`, {}), organizerHtml(app)]);
      assert.equal(withdrawn.status, 303);
      assert.equal(s2.status, 200);
      const page = decode(s2.text);
      const row = rowFor(page, anaId);
      if (row) {
        outcomes.listed += 1;
        assert.ok(row.includes(`value="${TEST_BASE_URL}${ana}"`), 'the link that was live at that moment');
        assert.ok(page.includes('Who has joined: 2 people'), 'and Who has joined agrees');
      } else {
        outcomes.gone += 1;
        assert.ok(!page.includes(secretOf(ana)), 'no removed secret on S2');
        assert.ok(page.includes('Who has joined: 1 person'), 'and Who has joined agrees');
      }
    } finally {
      await app.close();
    }
  }
  assert.equal(outcomes.listed + outcomes.gone, ROUNDS);
});

test('a draw and an S2 load sent together, 20 times: one whole bar state and the same link list (NFR10.2)', async () => {
  for (let round = 0; round < ROUNDS; round += 1) {
    const app = await startTestApp();
    try {
      await createEventVia(app);
      for (const name of ['Ana', 'Ben', 'Cy']) {
        await joinAs(app, { name, email: `${name.toLowerCase()}@example.com` });
      }
      const before = listOf((await organizerHtml(app)).text);
      const [drawn, s2] = await Promise.all([postDraw(app), organizerHtml(app)]);
      assert.equal(drawn.status, 303);
      assert.equal(s2.status, 200);
      const state = drawState(s2.text);
      assert.ok(state === 'ready' || state === 'locked', state);
      const locked = s2.text.includes('The draw has started. Everything is locked.');
      assert.equal(locked, state === 'locked', 'the bar text matches its state');
      assert.equal(s2.text.includes('data-testid="start-draw-button"'), state === 'ready', 'the control matches its state');
      assert.equal(listOf(s2.text), before, 'the same link list');
    } finally {
      await app.close();
    }
  }
});
