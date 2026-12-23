// W4 Questions over HTTP (US1.5, AC1.5.1-AC1.5.5, BR2.1-BR2.4, NFR9.2,
// NFR10.1).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, createEventVia, currentEventId, joinVia, postForm, saveJson, seedQuestions } from './helpers.js';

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
const questionsUrl = () => `${app.mainUrl}${organizerPath}/questions`;
const add = (text, required) => saveJson(questionsUrl(), 'POST', { text, required });
const edit = (questionId, body) => saveJson(`${questionsUrl()}/${encodeURIComponent(questionId)}`, 'PATCH', body);
const remove = (questionId) => saveJson(`${questionsUrl()}/${encodeURIComponent(questionId)}`, 'DELETE');
const get = async (path) => decode(await (await fetch(`${app.mainUrl}${path}`)).text());

test('adding a Required question answers 201 with it; it shows on S2 and on the join form without "(optional)" (AC1.5.1)', async () => {
  const response = await add('  What are your hobbies?  ', true);
  assert.equal(response.status, 201);
  const question = await response.json();
  assert.match(question.questionId, /^[A-Za-z0-9_-]{22}$/);
  assert.deepEqual({ ...question, questionId: 'id' }, { questionId: 'id', text: 'What are your hobbies?', required: true, position: 1 });
  await add('Any allergies?', false);

  const organizer = await get(organizerPath);
  assert.match(organizer, /data-testid="question-text-input"[^>]*value="What are your hobbies\?"|value="What are your hobbies\?"[^>]*data-testid="question-text-input"/);
  assert.ok(organizer.includes('data-testid="question-count">2 of 20<'));
  assert.ok(organizer.indexOf('What are your hobbies?') < organizer.indexOf('Any allergies?'));

  const eventPage = await get(`/e/${eventId}`);
  assert.ok(eventPage.includes('>What are your hobbies?</label>'));
  assert.ok(eventPage.includes('>Any allergies? (optional)</label>'));
});

test('editing the wording keeps the questionId and a guest\'s answer (AC1.5.2, BR2.2)', async () => {
  const { questionId } = await (await add('Hobbies?', true)).json();
  const welcome = await joinVia(app, eventId, { name: 'Ana Alpha', email: 'ana@example.com', [`answer-${questionId}`]: 'Pottery' });
  const response = await edit(questionId, { text: 'Your hobbies?' });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { questionId, text: 'Your hobbies?', required: true, position: 1 });
  const switched = await edit(questionId, { required: false });
  assert.equal((await switched.json()).required, false);
  const entry = await get(welcome.replace(/\/welcome$/, ''));
  assert.ok(entry.includes('Your hobbies?'));
  assert.ok(entry.includes('Pottery'));
  assert.deepEqual(await (await edit(questionId, { text: '   ' })).json(), {
    error: 'invalid',
    fields: [{ field: 'text', message: 'Not saved: a question needs some wording.' }]
  });
});

test('deleting a question removes its answers; the others keep their order (AC1.5.3, BR2.3)', async () => {
  const first = (await (await add('Hobbies?', true)).json()).questionId;
  const second = (await (await add('Allergies?', false)).json()).questionId;
  await joinVia(app, eventId, { name: 'Ana Alpha', email: 'ana@example.com', [`answer-${first}`]: 'Pottery', [`answer-${second}`]: 'Nuts' });
  const response = await remove(first);
  assert.equal(response.status, 204);
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM answer WHERE question_id = ?', first).n, 0);
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM answer WHERE question_id = ?', second).n, 1);
  const organizer = await get(organizerPath);
  assert.ok(!organizer.includes('Hobbies?'));
  assert.ok(organizer.includes('data-testid="question-count">1 of 20<'));
});

test('S2 marks a question as answered only when a guest gave a non-empty answer (C-04 text)', async () => {
  const [answered, blank] = seedQuestions(app.store, [{ text: 'Hobbies?', required: true }, { text: 'Allergies?', required: false }]);
  await joinVia(app, eventId, { name: 'Ana Alpha', email: 'ana@example.com', [`answer-${answered}`]: 'Pottery', [`answer-${blank}`]: '' });
  const organizer = await get(organizerPath);
  assert.match(organizer, new RegExp(`data-question-id="${answered}"[^>]*data-answered="true"`));
  assert.match(organizer, new RegExp(`data-question-id="${blank}"[^>]*data-answered="false"`));
});

test('the 21st add answers 409 with the limit message, and S2 shows the limit line (AC1.5.5)', async () => {
  seedQuestions(app.store, Array.from({ length: 20 }, (_, index) => ({ text: `Question ${index + 1}?`, required: false })));
  const response = await add('One more?', true);
  assert.equal(response.status, 409);
  assert.deepEqual(await response.json(), { error: 'not-allowed', reason: 'full', message: "You've reached the limit of 20 questions." });
  const organizer = await get(organizerPath);
  assert.match(organizer, /data-testid="question-limit"[^>]*>You've reached the limit of 20 questions\.</);
  assert.match(organizer, /data-testid="add-question-button"[^>]*hidden|hidden[^>]*data-testid="add-question-button"/);
});

test('two adds racing at 19 questions leave 20 and one limit answer (NFR9.2)', async () => {
  seedQuestions(app.store, Array.from({ length: 19 }, (_, index) => ({ text: `Question ${index + 1}?`, required: false })));
  const statuses = (await Promise.all([add('Race A?', true), add('Race B?', true)])).map((response) => response.status).sort();
  assert.deepEqual(statuses, [201, 409]);
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM question').n, 20);
});

test('an edit or delete of a deleted question answers 404 not-found (NFR10.1)', async () => {
  const { questionId } = await (await add('Hobbies?', true)).json();
  await remove(questionId);
  const edited = await edit(questionId, { text: 'Changed?' });
  assert.equal(edited.status, 404);
  assert.deepEqual(await edited.json(), { error: 'not-found' });
  assert.equal((await remove(questionId)).status, 404);
});

test('over-200 wording and an empty add are refused 400 with the messages (BR2.1, NFR9.1)', async () => {
  const long = await add('q'.repeat(201), true);
  assert.equal(long.status, 400);
  assert.deepEqual((await long.json()).fields, [{ field: 'text', message: 'Not saved: questions can be up to 200 characters.' }]);
  const empty = await add('   ', true);
  assert.equal(empty.status, 400);
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM question').n, 0);
  const malformed = await saveJson(questionsUrl(), 'POST', { text: 'Hobbies?', required: 'yes' });
  assert.equal(malformed.status, 400);
});

test('a guest who joined before a new required question sees "Needs an answer" on the read-only entry (BR2.4, AC1.5.4)', async () => {
  const welcome = await joinVia(app, eventId, { name: 'Ana Alpha', email: 'ana@example.com' });
  const { questionId } = await (await add('Favourite colour?', true)).json();
  await add('Any allergies?', false);
  const entry = await get(welcome.replace(/\/welcome$/, ''));
  assert.match(entry, /Favourite colour\?[\s\S]*data-testid="needs-answer"[^>]*>Needs an answer</);
  assert.equal((entry.match(/data-testid="needs-answer"/g) ?? []).length, 1, 'only the required one');
  await edit(questionId, { required: false });
  assert.ok(!(await get(welcome.replace(/\/welcome$/, ''))).includes('Needs an answer'));
});

test('after the draw every question change answers 409 drawn and S2 shows them as text (BR6.1)', async () => {
  const { questionId } = await (await add('Hobbies?', true)).json();
  await joinVia(app, eventId, { name: 'Ana Alpha', email: 'ana@example.com', [`answer-${questionId}`]: 'x' });
  await joinVia(app, eventId, { name: 'Ben Bravo', email: 'ben@example.com', [`answer-${questionId}`]: 'y' });
  await joinVia(app, eventId, { name: 'Cy Charlie', email: 'cy@example.com', [`answer-${questionId}`]: 'z' }); // U4 BR1.1: at least 3
  await postForm(`${app.mainUrl}${organizerPath}/draw`, {});
  for (const response of [await add('New?', true), await edit(questionId, { text: 'X?' }), await remove(questionId)]) {
    assert.equal(response.status, 409);
    assert.equal((await response.json()).reason, 'drawn');
  }
  const organizer = await get(organizerPath);
  assert.ok(!organizer.includes('data-testid="question-text-input"'));
  assert.ok(!organizer.includes('data-testid="add-question-button"'));
  assert.match(organizer, /data-testid="question-list-locked"[\s\S]*Hobbies\?/);
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM question').n, 1);
});
