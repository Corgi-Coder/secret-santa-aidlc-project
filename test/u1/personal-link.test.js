// WF5 Open a personal link (US5.1, BR5.5, BR4.4, NFR1.1).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  startTestApp,
  postForm,
  createEventVia,
  seedQuestions,
  currentEventId,
  joinVia
} from './helpers/index.js';

const NAMES = ['Ana Alpha', 'Ben Bravo', 'Cy Charlie', 'Dee Delta'];

let app;
let eventId;
let questionIds;
let organizerPath;
beforeEach(async () => {
  app = await startTestApp();
  organizerPath = await createEventVia(app, { name: 'Office Party 2026', giftExpectations: 'Spend about $25.' });
  questionIds = seedQuestions(app.store, [
    { text: 'What are your hobbies?', required: true },
    { text: 'Any allergies?', required: false }
  ]);
  eventId = currentEventId(app.store);
});
afterEach(async () => {
  await app.close();
});

async function joinAll() {
  const paths = {};
  for (const name of NAMES) {
    const key = name.split(' ')[0].toLowerCase();
    const welcome = await joinVia(app, eventId, {
      name,
      email: `${key}@example.com`,
      [`answer-${questionIds[0]}`]: `hobby-of-${key}`,
      [`answer-${questionIds[1]}`]: key === 'ana' ? `allergy-of-${key}` : ''
    });
    paths[name] = welcome.replace(/\/welcome$/, '');
  }
  return paths;
}

const decode = (page) => page.replaceAll('&#39;', "'");

// U3 FR4.1 replaces U1's interim read-only entry with the editable S5.
test('before the draw the personal link shows the editable S5 (BR5.5; U3 FR4.1, BR2.1)', async () => {
  const paths = await joinAll();
  const response = await fetch(`${app.mainUrl}${paths['Ben Bravo']}`);
  assert.equal(response.status, 200);
  const page = decode(await response.text());
  assert.match(page, /<h1[^>]*>Your entry — Office Party 2026<\/h1>/);
  assert.ok(page.includes("Changes save as you go. The draw hasn't started yet."));
  for (const text of ['Ben Bravo', 'ben@example.com', 'What are your hobbies?', 'hobby-of-ben', 'Any allergies? (optional)']) {
    assert.ok(page.includes(text), `missing ${text}`);
  }
  assert.ok(page.includes('data-testid="entry-form"'), 'editable');
  assert.ok(!page.includes('You are buying for'));
});

test('after the draw each personal link shows S6 with only that giver\'s match (US5.1, BR4.4, NFR1.1)', async () => {
  const paths = await joinAll();
  assert.equal((await postForm(`${app.mainUrl}${organizerPath}/draw`, {})).status, 303);
  const recipients = [];
  for (const giver of NAMES) {
    const response = await fetch(`${app.mainUrl}${paths[giver]}`);
    assert.equal(response.status, 200);
    const page = decode(await response.text());
    const heading = page.match(/<h1[^>]*>You are buying for: ([^<]+)<\/h1>/);
    assert.ok(heading, 'S6 heading');
    const recipient = heading[1];
    assert.notEqual(recipient, giver);
    recipients.push(recipient);
    const key = recipient.split(' ')[0].toLowerCase();
    assert.ok(page.includes('Gift expectations: Spend about $25.'));
    assert.ok(page.includes(`${recipient}'s answers`));
    assert.ok(page.indexOf('What are your hobbies?') < page.indexOf('Any allergies?'));
    assert.ok(page.includes(`hobby-of-${key}`));
    if (key !== 'ana') {
      assert.ok(page.includes('(No answer)'));
    }
    assert.ok(page.includes('Keep it secret!'));
    // No other guest's name or answers appear (NFR1.1).
    for (const other of NAMES.filter((name) => name !== recipient)) {
      assert.ok(!page.includes(other), `${other} appears on ${giver}'s page`);
      assert.ok(!page.includes(`hobby-of-${other.split(' ')[0].toLowerCase()}`));
    }
  }
  assert.deepEqual([...recipients].sort(), [...NAMES].sort());
});

test('the welcome page opens only for a guest secret (WF5 step 4, BR2.2)', async () => {
  const paths = await joinAll();
  assert.equal((await fetch(`${app.mainUrl}${paths['Ana Alpha']}/welcome`)).status, 200);
  assert.equal((await fetch(`${app.mainUrl}${organizerPath.replace('/o/', '/p/')}/welcome`)).status, 404);
  assert.equal((await fetch(`${app.mainUrl}/p/unknown-secret/welcome`)).status, 404);
});
