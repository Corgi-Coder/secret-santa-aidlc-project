// W3 Gift expectations autosave (US1.4, BR1.2, BR6.1, BR6.3).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, createEventVia, currentEventId, joinVia, postForm, saveJson } from './helpers.js';

let app;
let organizerPath;
beforeEach(async () => {
  app = await startTestApp();
  organizerPath = await createEventVia(app, { giftExpectations: 'Spend about $25.' });
});
afterEach(async () => {
  await app.close();
});

const save = (value) => saveJson(`${app.mainUrl}${organizerPath}/expectations`, 'PATCH', { value });

test('S2 shows the expectations field with its stored text and a polite status region', async () => {
  const page = await (await fetch(`${app.mainUrl}${organizerPath}`)).text();
  assert.match(page, /<textarea[^>]*data-testid="gift-expectations-input"[^>]*>Spend about \$25\.<\/textarea>/);
  assert.match(page, /data-testid="expectations-save-status"/);
  assert.match(page, /aria-live="polite"[^>]*data-testid="expectations-save-status"|data-testid="expectations-save-status"[^>]*aria-live="polite"/);
});

test('a save stores the trimmed text, answers it, and the event page shows it (AC1.4.1)', async () => {
  const response = await save('  Spend about $30. Homemade is fine.  ');
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  assert.deepEqual(await response.json(), { value: 'Spend about $30. Homemade is fine.' });
  const eventPage = await (await fetch(`${app.mainUrl}/e/${currentEventId(app.store)}`)).text();
  assert.ok(eventPage.includes('Gift expectations: Spend about $30. Homemade is fine.'));
  const again = await save('Spend about $30. Homemade is fine.');
  assert.equal(again.status, 200, 'saving the same value again is harmless (NFR10.4)');
});

test('2,001 characters answer 400 with the message and keep the stored text (BR1.2)', async () => {
  const response = await save('x'.repeat(2001));
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: 'invalid',
    fields: [{ field: 'value', message: 'Not saved: gift expectations can be up to 2,000 characters.' }]
  });
  assert.equal(app.store.get('SELECT gift_expectations FROM event').gift_expectations, 'Spend about $25.');
  assert.equal(await app.readLog(), '', 'refusals are not logged (NFR11.3)');
});

test('after the draw a save answers 409 drawn and changes nothing (AC1.4.2, BR6.1)', async () => {
  const eventId = currentEventId(app.store);
  await joinVia(app, eventId, { name: 'Ana Alpha', email: 'ana@example.com' });
  await joinVia(app, eventId, { name: 'Ben Bravo', email: 'ben@example.com' });
  await joinVia(app, eventId, { name: 'Cy Charlie', email: 'cy@example.com' }); // U4 BR1.1: at least 3
  await postForm(`${app.mainUrl}${organizerPath}/draw`, {});
  const response = await save('Changed after the draw');
  assert.equal(response.status, 409);
  assert.deepEqual(await response.json(), {
    error: 'not-allowed',
    reason: 'drawn',
    message: 'The draw has started. Everything is locked.'
  });
  assert.equal(app.store.get('SELECT gift_expectations FROM event').gift_expectations, 'Spend about $25.');
  const page = await (await fetch(`${app.mainUrl}${organizerPath}`)).text();
  assert.ok(!page.includes('data-testid="gift-expectations-input"'), 'read-only after the draw');
  assert.match(page, /data-testid="gift-expectations-text"[^>]*>Spend about \$25\./);
});

test('a malformed save (wrong type) answers 400 invalid and stores nothing', async () => {
  const response = await saveJson(`${app.mainUrl}${organizerPath}/expectations`, 'PATCH', { value: 42 });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error, 'invalid');
  assert.equal(app.store.get('SELECT gift_expectations FROM event').gift_expectations, 'Spend about $25.');
});

test('accepted saves are in the database file before the answer: they survive a restart (NFR7.1)', async () => {
  assert.equal((await save('Spend about $40.')).status, 200);
  assert.equal((await saveJson(`${app.mainUrl}${organizerPath}/questions`, 'POST', { text: 'Hobbies?', required: true })).status, 201);
  assert.equal((await saveJson(`${app.mainUrl}${organizerPath}/take-part`, 'PUT', { takingPart: true })).status, 200);
  await app.restart();
  const page = await (await fetch(`${app.mainUrl}${organizerPath}`)).text();
  assert.match(page, />Spend about \$40\.<\/textarea>/);
  assert.match(page, /value="Hobbies\?"/);
  assert.match(page, /data-testid="take-part-yes" checked|checked data-testid="take-part-yes"/);
});

test('S2 tells a visitor without scripts to turn them on, inside <noscript> (BR6.2, Q4)', async () => {
  const page = await (await fetch(`${app.mainUrl}${organizerPath}`)).text();
  assert.match(page, /<noscript><p[^>]*data-testid="scripts-off-notice">Turn on JavaScript in your browser to change these settings\.<\/p><\/noscript>/);
});
