// W5, W6 Withdraw and a removed link (US3.2; BR3.1-BR3.4): the confirmation
// page, S7b, joining again, the organizer's own entry and erasure
// (AC3.2.1-AC3.2.4, NFR1.3, NFR8.1).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { startTestApp, createEventVia, currentEventId, seedQuestions, joinAs, postForm, saveJson, secretOf, decode } from './helpers.js';

let app;
let organizerPath;
let eventId;
let hobbies;
let ana;
beforeEach(async () => {
  app = await startTestApp();
  organizerPath = await createEventVia(app, { name: 'Office Party 2026', takingPart: 'no' });
  eventId = currentEventId(app.store);
  [hobbies] = seedQuestions(app.store, [{ text: 'Hobbies?', required: true }]);
  ana = await joinAs(app, { name: 'zz-withdraw-me-4c1e', email: 'zz-4c1e@example.com', answers: { [hobbies]: 'zz-answer-4c1e' } });
  await joinAs(app, { name: 'Ben Bravo', email: 'ben@example.com', answers: { [hobbies]: 'Chess' } });
});
afterEach(async () => {
  await app.close();
});

const page = async (path) => {
  const response = await fetch(`${app.mainUrl}${path}`, { redirect: 'manual' });
  return { status: response.status, location: response.headers.get('location'), text: decode(await response.text()) };
};
const withdraw = (path) => postForm(`${app.mainUrl}${path}/withdraw`, {});
const countLine = async () => (await page(`/e/${eventId}`)).text.match(/data-testid="joined-count"[^>]*>([^<]*)</)?.[1];

test('the confirmation page shows the C-04 text, a Withdraw button and a Cancel link back to S5 (AC3.2.1, AC3.2.2, BR3.1)', async () => {
  const { status, text } = await page(`${ana}/withdraw`);
  assert.equal(status, 200);
  assert.match(text, /<h1[^>]*>Withdraw from Office Party 2026\?<\/h1>/);
  assert.ok(text.includes('Your entry and answers will be removed.'));
  assert.ok(text.includes(`action="${ana}/withdraw"`));
  assert.match(text, /data-testid="withdraw-confirm"[^>]*>Withdraw</);
  assert.match(text, new RegExp(`href="${ana}"[^>]*data-testid="withdraw-cancel"[^>]*>Cancel<`));
  assert.ok(!text.includes('zz-'), 'no guest data on the confirmation page (NFR1.2)');
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM guest').n, 2, 'opening it changes nothing');
});

test('Withdraw removes the entry, redirects to the link, which shows S7b; the count drops by one (AC3.2.1, AC3.2.3, BR3.1, BR3.3)', async () => {
  assert.equal(await countLine(), '2 people have joined so far.');
  const response = await withdraw(ana);
  assert.equal(response.status, 303);
  assert.equal(response.headers.get('location'), ana);
  const removed = await page(ana);
  assert.equal(removed.status, 200);
  assert.match(removed.text, /<h1[^>]*>This entry was removed\.<\/h1>/);
  assert.ok(removed.text.includes('You withdrew from this event.'));
  assert.match(removed.text, new RegExp(`href="/e/${eventId}"[^>]*>Go to the event page<`));
  assert.ok(!removed.text.includes('zz-'));
  assert.equal(await countLine(), '1 person has joined so far.');
  const welcome = await page(`${ana}/welcome`);
  assert.equal(welcome.status, 200);
  assert.ok(welcome.text.includes('This entry was removed.'), 'the welcome page shows S7b too');
});

test('the guest and answers are gone and the marker holds no personal data (BR3.1, NFR1.3, NFR8.1)', async () => {
  await withdraw(ana);
  assert.equal(app.store.get("SELECT COUNT(*) AS n FROM guest WHERE email_key = 'zz-4c1e@example.com'").n, 0);
  assert.equal(app.store.get("SELECT COUNT(*) AS n FROM answer WHERE text = 'zz-answer-4c1e'").n, 0);
  const marker = app.store.get('SELECT * FROM link_secret WHERE secret = ?', secretOf(ana));
  assert.equal(marker.kind, 'removed');
  assert.ok(!JSON.stringify(marker).includes('zz-'));
  for (const path of [organizerPath, `/e/${eventId}`, ana, `${ana}/welcome`]) {
    assert.ok(!(await page(path)).text.includes('zz-'), `${path} shows the withdrawn guest`);
  }
  // NFR8.1: compaction, then a raw byte search of the file and its -wal.
  assert.deepEqual(app.store.compact(), { ok: true });
  for (const file of [app.settings.dbPath, `${app.settings.dbPath}-wal`]) {
    if (existsSync(file)) {
      const bytes = readFileSync(file);
      for (const text of ['zz-withdraw-me-4c1e', 'zz-4c1e@example.com', 'zz-answer-4c1e']) {
        assert.equal(bytes.indexOf(Buffer.from(text, 'utf8')), -1, `${text} still in ${file}`);
      }
    }
  }
});

test('a second withdraw redirects to S7b; a later save answers 404; nothing else changes (BR3.3, NFR10.4)', async () => {
  await withdraw(ana);
  const again = await withdraw(ana);
  assert.equal(again.status, 303);
  assert.equal(again.headers.get('location'), ana);
  const saveForm = await postForm(`${app.mainUrl}${ana}`, { name: 'Back' });
  assert.equal(saveForm.status, 303, 'the no-script form redirects too');
  const patch = await saveJson(`${app.mainUrl}${ana}/fields/name`, 'PATCH', { value: 'Back' });
  assert.equal(patch.status, 404);
  assert.deepEqual(await patch.json(), { error: 'not-found' });
  assert.equal(app.store.get("SELECT COUNT(*) AS n FROM link_secret WHERE kind = 'removed'").n, 1);
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM guest').n, 1);
  assert.equal((await page(`${ana}/withdraw`)).text.includes('This entry was removed.'), true);
});

test('joining again with the same email gives a new link; the old one still shows S7b (AC3.2.4, BR3.3)', async () => {
  await withdraw(ana);
  const again = await joinAs(app, { name: 'Ana Again', email: 'ZZ-4c1e@example.com', answers: { [hobbies]: 'x' } });
  assert.notEqual(again, ana);
  assert.ok((await page(`${again}`)).text.includes('Your entry — Office Party 2026'));
  assert.ok((await page(ana)).text.includes('This entry was removed.'));
});

test('the organizer withdrawing from their own entry switches take-part to No, shown on S2 (BR3.2, Q1)', async () => {
  await saveJson(`${app.mainUrl}${organizerPath}/take-part`, 'PUT', { takingPart: true });
  const joined = await postForm(`${app.mainUrl}${organizerPath}/join`, { name: 'Olga', email: 'olga@example.com', [`answer-${hobbies}`]: 'Books' });
  const olga = joined.headers.get('location').replace(/\/welcome$/, '');
  assert.equal(app.store.get('SELECT organizer_takes_part FROM event').organizer_takes_part, 1);
  assert.equal((await withdraw(olga)).status, 303);
  assert.equal(app.store.get('SELECT organizer_takes_part FROM event').organizer_takes_part, 0);
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM guest WHERE is_organizer = 1').n, 0);
  const s2 = (await page(organizerPath)).text;
  assert.match(s2, /data-testid="take-part-no"[^>]*checked|checked[^>]*data-testid="take-part-no"/);
  assert.ok(!/data-testid="take-part-yes"[^>]*checked|checked[^>]*data-testid="take-part-yes"/.test(s2));
});

test('after the draw withdrawing answers 409 with S6 and nothing is removed (BR3.4, AC4.4.1)', async () => {
  await joinAs(app, { name: 'Cy Charlie', email: 'cy@example.com', answers: { [hobbies]: 'Golf' } }); // U4 BR1.1: at least 3
  await postForm(`${app.mainUrl}${organizerPath}/draw`, {});
  const response = await withdraw(ana);
  assert.equal(response.status, 409);
  assert.match(decode(await response.text()), /You are buying for: (Ben Bravo|Cy Charlie)</);
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM guest').n, 3);
  const confirm = await page(`${ana}/withdraw`);
  assert.match(confirm.text, /You are buying for: (Ben Bravo|Cy Charlie)</, 'the confirmation page is not shown');
  assert.ok(!confirm.text.includes('Your entry and answers will be removed.'));
});
