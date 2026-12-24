// S2 "Lost a link?" (US6.1; BR1.1, BR1.4, BR5.1, AC6.1.1-AC6.1.3, NFR1.2,
// NFR4.1). Revision 2 (Q5 = A): one warning above a numbered list of every
// guest, each row with "name (email)", their personal link already shown and
// Copy, in picker order, before and after the draw. The three live parts
// carry data-live-part, and the draw bar its state.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  startTestApp,
  createEventVia,
  joinAs,
  postForm,
  postDraw,
  organizerUrl,
  guestIds,
  liveSecretOf,
  secretOf,
  decode,
  TEST_BASE_URL
} from './helpers.js';

const WARNING = "Send each link only to that guest. If you open one yourself, you'll see who they're buying for.";

let app;
beforeEach(async () => {
  app = await startTestApp();
  await createEventVia(app);
});
afterEach(async () => {
  await app.close();
});

const s2 = async () => decode(await (await fetch(organizerUrl(app))).text());
const section = (page) => page.match(/<section[^>]*data-testid="lost-link-section"[\s\S]*?<\/section>/)?.[0] ?? '';
const idOf = (email) => app.store.get('SELECT guest_id FROM guest WHERE email = ?', email).guest_id;

// Each row: its guest id, its "name (email)" text, its field label, the
// field's value and whether its Copy button is there, read in page order.
function rows(page) {
  return [...section(page).matchAll(/<li class="question-row guest-link-row" data-guest-id="([^"]*)" data-testid="guest-link-row">([\s\S]*?)<\/li>/g)].map((match, index) => {
    const n = index + 1;
    const body = match[2];
    return {
      guestId: match[1],
      text: body.match(/<p class="guest-link-name"[^>]*>([^<]*)<\/p>/)?.[1],
      label: body.match(new RegExp(`<label for="guest-link-${n}">([^<]*)</label>`))?.[1],
      value: body.match(new RegExp(`<input id="guest-link-${n}" type="text" readonly value="([^"]*)" data-testid="guest-link-${n}-input">`))?.[1],
      copy: body.includes(`data-testid="guest-link-${n}-copy"`)
    };
  });
}

async function joinFour() {
  const omar = await joinAs(app, { name: 'Omar', email: 'omar@example.com' });
  const zed = await joinAs(app, { name: 'alex', email: 'zed@example.com' });
  const amy = await joinAs(app, { name: 'Alex', email: 'amy@example.com' });
  const organizer = await postForm(`${organizerUrl(app)}/join`, { name: 'Émile', email: 'emile@example.com' });
  assert.equal(organizer.status, 303, 'the organizer joins as a guest');
  const emile = organizer.headers.get('location').replace(/\/welcome$/, '');
  return { omar, zed, amy, emile };
}

const linkOf = (path) => `${TEST_BASE_URL}${path}`;

test('with no guests: "No one has joined yet.", no warning and no list (BR1.1)', async () => {
  const lost = section(await s2());
  assert.match(lost, /data-testid="lost-link-empty"[^>]*>No one has joined yet\.</);
  assert.ok(!lost.includes('guest-link-list'), 'no list');
  assert.ok(!lost.includes(WARNING), 'no warning');
  assert.ok(!lost.includes('<form') && !lost.includes('<select') && !lost.includes('<dialog'), 'no picker or dialog');
});

test('with guests: the warning first, then an ol guest-link-list styled like the questions (BR1.1, Q5, NFR4.1)', async () => {
  await joinFour();
  const lost = section(await s2());
  assert.match(lost, new RegExp(`<p class="lost-link-warning" data-testid="lost-link-warning">${WARNING.replace(/[.?]/g, '\\$&')}</p>\\s*<ol class="question-list guest-link-list" data-testid="guest-link-list">`));
  assert.ok(!lost.includes('<form') && !lost.includes('<select') && !lost.includes('<dialog'), 'the picker and dialog are gone');
  assert.ok(!lost.includes('role="alert"'), 'the alert region is gone');
});

test('rows read "name (email)" in picker order with the live link, label and Copy, the organizer included (BR1.1, AC6.1.1, AC6.1.2)', async () => {
  const paths = await joinFour();
  assert.deepEqual(rows(await s2()), [
    { guestId: idOf('amy@example.com'), text: 'Alex (amy@example.com)', label: "Alex's personal link", value: linkOf(paths.amy), copy: true },
    { guestId: idOf('zed@example.com'), text: 'alex (zed@example.com)', label: "alex's personal link", value: linkOf(paths.zed), copy: true },
    { guestId: idOf('emile@example.com'), text: 'Émile (emile@example.com)', label: "Émile's personal link", value: linkOf(paths.emile), copy: true },
    { guestId: idOf('omar@example.com'), text: 'Omar (omar@example.com)', label: "Omar's personal link", value: linkOf(paths.omar), copy: true }
  ]);
});

// Found in the real-browser check (2026-12-23): the ol's own numbers do not
// show because the rows are cards, so each row shows its number the way a
// question row does (Q5: "a numbered list ... similar to the questions").
test('each row shows its number first, like a question row, hidden from screen readers (BR1.1, Q5)', async () => {
  await joinFour();
  const numbers = [...section(await s2()).matchAll(/<li class="question-row guest-link-row"[^>]*>\s*<span class="question-number" aria-hidden="true">(\d+)<\/span>/g)].map((m) => m[1]);
  assert.deepEqual(numbers, ['1', '2', '3', '4']);
});

test('after the draw the list is the same and no match is listed (AC6.1.3, AC4.4.2)', async () => {
  await joinFour();
  const before = rows(await s2());
  assert.equal((await postDraw(app)).status, 303);
  const page = await s2();
  assert.deepEqual(rows(page), before);
  assert.ok(page.includes('The draw has started. Everything is locked.'));
  assert.ok(!section(page).replace(WARNING, '').includes('buying for'));
});

test('a withdrawn guest has no row and their old secret is not on S2; a rejoin shows the new link (BR1.1, BR1.4)', async () => {
  const paths = await joinFour();
  const omarId = idOf('omar@example.com');
  assert.equal((await postForm(`${app.mainUrl}${paths.omar}/withdraw`, {})).status, 303);
  let page = await s2();
  assert.ok(!rows(page).some((row) => row.guestId === omarId), 'no row for Omar');
  assert.ok(!page.includes(secretOf(paths.omar)), 'the removed secret is not on S2');
  assert.equal(rows(page).length, 3);
  const again = await joinAs(app, { name: 'Omar', email: 'omar@example.com' });
  page = await s2();
  assert.equal(rows(page).find((row) => row.text === 'Omar (omar@example.com)').value, linkOf(again));
  assert.ok(!page.includes(secretOf(paths.omar)));
});

test('every live secret on S2 is in its own row only (BR1.1, BR1.5)', async () => {
  await joinFour();
  const page = await s2();
  const lost = section(page);
  for (const guestId of guestIds(app)) {
    const secret = liveSecretOf(app, guestId);
    assert.ok(lost.includes(`/p/${secret}`), 'the link is in the list');
    assert.ok(!page.replace(lost, '').includes(secret), 'and nowhere else on S2');
  }
});

test('the section heading takes focus (tabindex -1) for the live update (BR5.1, NFR4.1)', async () => {
  assert.match(section(await s2()), /<h2 id="lost-link-heading" tabindex="-1">Lost a link\?<\/h2>/);
  await joinFour();
  assert.match(section(await s2()), /<h2 id="lost-link-heading" tabindex="-1">Lost a link\?<\/h2>/);
});

test('Who has joined, "Lost a link?" and the draw bar carry data-live-part; the draw bar its state (BR5.1)', async () => {
  const state = (page) => page.match(/<section class="draw-bar"[^>]*data-draw-state="([^"]+)"/)?.[1];
  let page = await s2();
  assert.equal((page.match(/data-live-part="/g) ?? []).length, 3, 'three parts');
  assert.match(page, /<div class="who-joined" data-live-part="who-joined" data-joined-count="\d+">\s*<h2 id="who-joined-heading"/);
  assert.match(page, /<section class="page-section" aria-labelledby="lost-link-heading" data-testid="lost-link-section" data-live-part="lost-link">/);
  assert.match(page, /<section class="draw-bar" aria-label="Draw" data-testid="draw-bar" data-live-part="draw-bar" data-draw-state="too-few">/);
  const whoPart = page.match(/<div class="who-joined" data-live-part="who-joined" data-joined-count="\d+">[\s\S]*?<\/div>/)[0];
  assert.ok(!whoPart.includes('take-part'), 'the take-part choice is outside the live part');
  await joinFour();
  page = await s2();
  assert.equal(state(page), 'ready');
  await postDraw(app);
  assert.equal(state(await s2()), 'locked');
});
