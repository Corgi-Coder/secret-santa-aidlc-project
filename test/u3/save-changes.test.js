// W4 Save my entry without scripts (US3.1; BR2.4, Q2): POST /p/{secret}
// saves each passing field and shows the refused ones with their messages.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, createEventVia, seedQuestions, joinAs, postForm, valueOf, decode } from './helpers.js';

let app;
let organizerPath;
let hobbies;
let ana;
beforeEach(async () => {
  app = await startTestApp();
  organizerPath = await createEventVia(app, { name: 'Office Party 2026' });
  [hobbies] = seedQuestions(app.store, [{ text: 'What are your hobbies?', required: true }]);
  ana = await joinAs(app, { name: 'Ana Alpha', email: 'ana@example.com', answers: { [hobbies]: 'Pottery' } });
  await joinAs(app, { name: 'Ben Bravo', email: 'ben@example.com', answers: { [hobbies]: 'Chess' } });
});
afterEach(async () => {
  await app.close();
});

const saveForm = (fields) => postForm(`${app.mainUrl}${ana}`, fields);
const stored = () => app.store.get("SELECT g.name, g.email, a.text FROM guest g JOIN answer a ON a.guest_id = g.guest_id WHERE g.name LIKE 'Ana%'");

test('S5 carries a "Save changes" button in a form posting to the entry address (BR2.4)', async () => {
  const page = await (await fetch(`${app.mainUrl}${ana}`)).text();
  assert.ok(page.includes(`action="${ana}"`));
  assert.match(page, /data-testid="save-changes-button"[^>]*>Save changes</);
});

test('every field passing: 200, S5 with the stored values and "Your changes are saved." (BR2.4)', async () => {
  const response = await saveForm({ name: ' Ana A. ', email: 'ana.a@example.com', [`answer-${hobbies}`]: 'Pottery, hiking', guest_id: 'ignored' });
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /data-testid="entry-saved"[^>]*>Your changes are saved\.</);
  assert.equal(valueOf(html, 'entry-name-input'), 'Ana A.');
  assert.deepEqual({ ...stored() }, { name: 'Ana A.', email: 'ana.a@example.com', text: 'Pottery, hiking' });
  assert.ok(!html.includes('data-testid="error-summary"'));
});

test('a bad email and a good name: 400, the name saved, the typed email kept with its message and the summary (BR2.4, Q2, NFR4.1)', async () => {
  const response = await saveForm({ name: 'Ana Changed', email: 'not-an-email', [`answer-${hobbies}`]: 'Pottery' });
  assert.equal(response.status, 400);
  const html = await response.text();
  const page = decode(html);
  assert.equal(valueOf(html, 'entry-email-input'), 'not-an-email', 'what was typed');
  assert.equal(valueOf(html, 'entry-name-input'), 'Ana Changed');
  assert.ok(page.includes('Not saved: Enter an email like name@example.com.'));
  assert.match(page, /data-testid="error-summary"[\s\S]*<a href="#field-email">Not saved: Enter an email like name@example\.com\.<\/a>/);
  assert.ok(!page.includes('Your changes are saved.'));
  assert.deepEqual({ ...stored() }, { name: 'Ana Changed', email: 'ana@example.com', text: 'Pottery' });
});

test('only an email-taken refusal answers 409 (BR2.3, BR2.4)', async () => {
  const response = await saveForm({ name: 'Ana', email: 'BEN@example.com' });
  assert.equal(response.status, 409);
  assert.ok(decode(await response.text()).includes('Not saved: This email has already joined.'));
  assert.equal(stored().email, 'ana@example.com');
  assert.equal(stored().name, 'Ana');
});

test('after the draw the form answers 409 with S6 and saves nothing (BR2.5)', async () => {
  await joinAs(app, { name: 'Cy Charlie', email: 'cy@example.com', answers: { [hobbies]: 'Golf' } }); // U4 BR1.1: at least 3
  await postForm(`${app.mainUrl}${organizerPath}/draw`, {});
  const response = await saveForm({ name: 'Changed' });
  assert.equal(response.status, 409);
  assert.match(decode(await response.text()), /You are buying for: (Ben Bravo|Cy Charlie)</);
  assert.equal(stored().name, 'Ana Alpha');
});
