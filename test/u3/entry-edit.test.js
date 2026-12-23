// W3 Edit my entry (US3.1; BR2.1-BR2.3, BR2.5): S5 and the field saves
// (AC3.1.1-AC3.1.3, NFR1.2).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, createEventVia, seedQuestions, joinAs, postForm, saveJson, valueOf, secretOf, decode } from './helpers.js';

let app;
let organizerPath;
let hobbies;
let allergies;
let colour;
let ana;
let ben;
beforeEach(async () => {
  app = await startTestApp();
  organizerPath = await createEventVia(app, { name: 'Office Party 2026' });
  [hobbies, allergies] = seedQuestions(app.store, [
    { text: 'What are your hobbies?', required: true },
    { text: 'Any allergies?', required: false }
  ]);
  ana = await joinAs(app, { name: 'Ana Alpha', email: 'ana@example.com', answers: { [hobbies]: 'Pottery, hiking', [allergies]: '' } });
  ben = await joinAs(app, { name: 'Ben Bravo-7c', email: 'ben-7c@example.com', answers: { [hobbies]: 'ben-hobby-7c' } });
  // A required question added after both joined (AC1.5.4).
  colour = (await (await saveJson(`${app.mainUrl}${organizerPath}/questions`, 'POST', { text: 'Your favourite colour?', required: true })).json()).questionId;
});
afterEach(async () => {
  await app.close();
});

const get = async (path) => {
  const response = await fetch(`${app.mainUrl}${path}`);
  return { status: response.status, html: await response.text() };
};
const save = (path, field, value) => saveJson(`${app.mainUrl}${path}/fields/${field}`, 'PATCH', { value });
const storedName = () => app.store.get("SELECT name FROM guest WHERE email_key = 'ana@example.com'")?.name;

test('S5 shows the heading, the intro, Ana\'s values, "(optional)", "Needs an answer" and the withdraw section (AC3.1.1, BR2.1)', async () => {
  const { status, html } = await get(ana);
  assert.equal(status, 200);
  const page = decode(html);
  assert.match(page, /<h1[^>]*>Your entry — Office Party 2026<\/h1>/);
  assert.ok(page.includes("Changes save as you go. The draw hasn't started yet."));
  assert.equal(valueOf(html, 'entry-name-input'), 'Ana Alpha');
  assert.equal(valueOf(html, 'entry-email-input'), 'ana@example.com');
  assert.ok(page.includes('>Pottery, hiking</textarea>'));
  assert.ok(page.includes('>Any allergies? (optional)</label>'));
  assert.ok(page.includes('>What are your hobbies?</label>'));
  assert.match(page, /Your favourite colour\?[\s\S]*data-testid="needs-answer"[^>]*>Needs an answer</);
  assert.equal((page.match(/data-testid="needs-answer"/g) ?? []).length, 1);
  assert.ok(page.includes("Can't take part?"));
  assert.match(page, /data-testid="withdraw-button"[^>]*>Withdraw from event</);
  assert.ok(page.includes(`data-save-url="${ana}/fields/name"`));
  assert.ok(page.includes(`data-save-url="${ana}/fields/answer-${colour}"`));
  assert.ok(!page.includes('-7c'), 'no other guest\'s data (NFR1.2)');
});

test('each field has a label and its own polite live region (NFR4.1)', async () => {
  const { html } = await get(ana);
  for (const [input, status] of [['entry-name-input', 'entry-name-status'], ['entry-email-input', 'entry-email-status'], ['entry-answer-input-1', 'entry-answer-status-1']]) {
    const id = html.match(new RegExp(`id="([^"]+)"[^>]*data-testid="${input}"`))?.[1];
    assert.ok(id, `${input} has an id`);
    assert.ok(html.includes(`<label for="${id}">`), `${input} has a label`);
    assert.match(html, new RegExp(`role="status" aria-live="polite"[^>]*data-testid="${status}"`));
  }
});

test('PATCH saves the name, the email and an answer, answering only the stored value; S5 and S6 show them (AC3.1.1, BR2.1)', async () => {
  const name = await save(ana, 'name', '  Ana A.  ');
  assert.equal(name.status, 200);
  assert.deepEqual(await name.json(), { value: 'Ana A.' });
  assert.deepEqual(await (await save(ana, 'email', 'Ana.A@Example.com')).json(), { value: 'Ana.A@Example.com' });
  assert.deepEqual(await (await save(ana, `answer-${colour}`, 'Green')).json(), { value: 'Green' });
  const { html } = await get(ana);
  assert.equal(valueOf(html, 'entry-name-input'), 'Ana A.');
  assert.equal(valueOf(html, 'entry-email-input'), 'Ana.A@Example.com');
  assert.ok(html.includes('>Green</textarea>'));
  assert.ok(!html.includes('Needs an answer'), 'filled, so no mark');
  // U4 BR1.1: the draw needs at least 3, so Cy joins; Ana's giver is Ben or Cy.
  const cy = await joinAs(app, { name: 'Cy Charlie', email: 'cy@example.com', answers: { [hobbies]: 'Golf', [colour]: 'Red' } });
  await postForm(`${app.mainUrl}${organizerPath}/draw`, {});
  const pages = [decode((await get(ben)).html), decode((await get(cy)).html)];
  const match = pages.find((page) => page.includes('You are buying for: Ana A.<'));
  assert.ok(match, 'Ana\'s giver sees her new name');
  assert.ok(match.includes('Green'));
});

test('each rule refusal answers 400 with its "Not saved:" message and keeps the stored value (BR2.2)', async () => {
  const cases = [
    ['name', '', 'Not saved: Enter your name.'],
    ['name', 'n'.repeat(61), 'Not saved: Names can be up to 60 characters.'],
    ['email', 'ana-at-example', 'Not saved: Enter an email like name@example.com.'],
    [`answer-${hobbies}`, ' ', 'Not saved: Answer this question.'],
    [`answer-${allergies}`, 'a'.repeat(1001), 'Not saved: Answers can be up to 1,000 characters.']
  ];
  for (const [field, value, message] of cases) {
    const response = await save(ana, field, value);
    assert.equal(response.status, 400, field);
    assert.deepEqual(await response.json(), { error: 'invalid', fields: [{ field, message }] });
  }
  assert.equal(storedName(), 'Ana Alpha');
  const { html } = await get(ana);
  assert.ok(html.includes('>Pottery, hiking</textarea>'));
});

test('another guest\'s email answers 409 email-taken; own email in capitals is saved (AC3.1.2, BR2.3)', async () => {
  const taken = await save(ana, 'email', ' BEN-7C@example.com ');
  assert.equal(taken.status, 409);
  assert.deepEqual(await taken.json(), { error: 'not-allowed', reason: 'email-taken', message: 'Not saved: This email has already joined.' });
  assert.equal((await save(ana, 'email', 'ANA@example.com')).status, 200);
});

test('an unknown field answers 404; a value that is not a string answers 400 (NFR3.2, BR2.2)', async () => {
  for (const field of ['nickname', 'answer-', `answer-${hobbies}x`, 'answer-%3Cb%3E']) {
    const response = await save(ana, field, 'x');
    assert.equal(response.status, 404, field);
    assert.deepEqual(await response.json(), { error: 'not-found' });
  }
  const notString = await saveJson(`${app.mainUrl}${ana}/fields/name`, 'PATCH', { value: 42 });
  assert.equal(notString.status, 400);
  assert.equal((await notString.json()).error, 'invalid');
  const missing = await saveJson(`${app.mainUrl}${ana}/fields/name`, 'PATCH', {});
  assert.equal(missing.status, 400);
  assert.equal(storedName(), 'Ana Alpha');
});

test('after the draw a save answers 409 drawn and the link shows S6 (AC3.1.3, AC4.4.1, BR2.5)', async () => {
  await joinAs(app, { name: 'Cy Charlie', email: 'cy@example.com', answers: { [hobbies]: 'Golf', [colour]: 'Red' } }); // U4 BR1.1: at least 3
  await postForm(`${app.mainUrl}${organizerPath}/draw`, {});
  const response = await save(ana, 'name', 'Changed');
  assert.equal(response.status, 409);
  assert.deepEqual(await response.json(), { error: 'not-allowed', reason: 'drawn', message: 'Not saved: The draw has started. Everything is locked.' });
  assert.equal(storedName(), 'Ana Alpha');
  const page = decode((await get(ana)).html);
  assert.match(page, /You are buying for: (Ben Bravo-7c|Cy Charlie)</);
  assert.ok(!page.includes('data-testid="entry-form"'));
  assert.equal(secretOf(ana).length, 22);
});
