// W2 Who has joined (US1.6, AC1.6.1-AC1.6.3, BR3.1, NFR1.1).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, createEventVia, currentEventId, joinVia, postForm, seedQuestions } from './helpers.js';

let app;
let organizerPath;
let eventId;
beforeEach(async () => {
  app = await startTestApp();
  organizerPath = await createEventVia(app);
  eventId = currentEventId(app.store);
});
afterEach(async () => {
  await app.close();
});

const decode = (page) => page.replaceAll('&#39;', "'");
const organizerPage = async () => decode(await (await fetch(`${app.mainUrl}${organizerPath}`)).text());
const namesOn = (page) => [...page.matchAll(/<li class="joined-name">([^<]*)<\/li>/g)].map((match) => match[1]);

test('4 guests: their names alphabetically ignoring case and accents, and "4 people" (AC1.6.1, BR3.1)', async () => {
  for (const [name, email] of [['Omar', 'omar@example.com'], ['émile', 'emile@example.com'], ['Ana', 'ana@example.com'], ['Dev', 'dev@example.com']]) {
    await joinVia(app, eventId, { name, email });
  }
  const page = await organizerPage();
  assert.match(page, /<h2[^>]*data-testid="who-joined-heading"[^>]*>Who has joined: 4 people<\/h2>/);
  assert.deepEqual(namesOn(page), ['Ana', 'Dev', 'émile', 'Omar']);
});

test('1 guest: "Who has joined: 1 person"', async () => {
  await joinVia(app, eventId, { name: 'Ana', email: 'ana@example.com' });
  const page = await organizerPage();
  assert.match(page, />Who has joined: 1 person<\/h2>/);
  assert.deepEqual(namesOn(page), ['Ana']);
});

test('no guests: the empty-state message (AC1.6.2)', async () => {
  const page = await organizerPage();
  assert.match(page, /data-testid="who-joined-empty"[^>]*>No one has joined yet\. Share the event link\.</);
  assert.deepEqual(namesOn(page), []);
});

test('S2 holds no answer text, email or match, before and after the draw (AC1.6.3, NFR1.1)', async () => {
  const [questionId] = seedQuestions(app.store, [{ text: 'Hobbies?', required: true }]);
  for (const key of ['ana', 'ben', 'cy']) {
    await joinVia(app, eventId, { name: `Guest-${key}`, email: `${key}-mail@example.com`, [`answer-${questionId}`]: `hobby-${key}-zz` });
  }
  // U5 BR1.1, AC6.1.2 changed the email part: "Lost a link?" shows
  // "name (email)" so two guests with one name are told apart (revision 2: a
  // numbered list in place of the picker, with one fixed warning that says
  // "… who they're buying for." and names no one). Who has joined still
  // shows names only, and the email appears nowhere else.
  const check = (page) => {
    const lostLink = page.match(/<section[^>]*data-testid="lost-link-section"[\s\S]*?<\/section>/)?.[0] ?? '';
    const outsideList = page.replace(lostLink, '');
    const warning = lostLink.match(/<p class="lost-link-warning" data-testid="lost-link-warning">[^<]*<\/p>/)?.[0] ?? '';
    for (const key of ['ana', 'ben', 'cy']) {
      assert.ok(page.includes(`Guest-${key}`), `name Guest-${key} shown`);
      assert.ok(!outsideList.includes(`${key}-mail@example.com`), `email of ${key} on S2 outside "Lost a link?"`);
      assert.ok(lostLink.includes(`Guest-${key} (${key}-mail@example.com)`), `"Lost a link?" tells ${key} apart`);
      assert.ok(!page.includes(`hobby-${key}-zz`), `answer of ${key} on S2`);
    }
    assert.ok(!page.replace(warning, '').includes('buying for'));
  };
  check(await organizerPage());
  assert.equal((await postForm(`${app.mainUrl}${organizerPath}/draw`, {})).status, 303);
  const after = await organizerPage();
  check(after);
  assert.ok(!/Guest-\w+[^<]*(→|->)/.test(after), 'no pairing');
});
