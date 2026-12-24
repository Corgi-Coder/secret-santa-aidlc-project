// Questions on the create-event form (host feedback 2026-12-24): the
// organizer can write the guests' questions while creating the event. Blank
// rows are skipped; a refused form keeps every typed row.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, postForm } from '../u1/helpers/index.js';
import { validateNewQuestions, MESSAGES } from '../../src/logic/validate.js';
import { MAX_QUESTIONS } from '../../src/logic/questions.js';

const rowsOf = (page) => [...page.matchAll(/<li class="question-row new-question-row"[^>]*>/g)].map((match) => match[0]);

test('validateNewQuestions skips blank rows, trims and reads Required or Optional', () => {
  const checked = validateNewQuestions([
    { text: '  Favourite colour?  ', required: 'required' },
    { text: '   ', required: 'optional' },
    { text: 'Any allergies?', required: 'optional' },
    { text: 'Shoe size?' }
  ]);
  assert.deepEqual(checked, {
    ok: true,
    value: [
      { text: 'Favourite colour?', required: true },
      { text: 'Any allergies?', required: false },
      { text: 'Shoe size?', required: true }
    ]
  });
});

test('validateNewQuestions refuses a question over 200 characters, naming its row', () => {
  const checked = validateNewQuestions([{ text: 'ok' }, { text: '' }, { text: 'x'.repeat(201) }, { text: '🎁'.repeat(200) }]);
  assert.deepEqual(checked, { ok: false, errors: [{ field: 'question-3', message: MESSAGES.newQuestionLong }] });
  assert.equal(MESSAGES.newQuestionLong, 'Error: Questions can be up to 200 characters.');
});

test('validateNewQuestions treats missing or non-text rows as blank', () => {
  assert.deepEqual(validateNewQuestions([]), { ok: true, value: [] });
  assert.deepEqual(validateNewQuestions([{ text: 42 }, { text: undefined }]), { ok: true, value: [] });
  assert.deepEqual(validateNewQuestions(undefined), { ok: true, value: [] });
});

let app;
beforeEach(async () => {
  app = await startTestApp();
});
afterEach(async () => {
  await app.close();
});

const VALID = { name: 'Office Party 2026', giftExpectations: 'Spend about $25.', takingPart: 'no' };
const storedQuestions = () =>
  app.store.all('SELECT text, required, position FROM question ORDER BY position').map((row) => ({ ...row }));

test('S1 offers the questions with three rows showing and the rest behind "Add a question"', async () => {
  const page = await (await fetch(`${app.mainUrl}/`)).text();
  assert.ok(page.includes('Questions for guests (optional)'));
  assert.ok(page.includes('You can also add or change questions later on the organizer page.'));
  const rows = rowsOf(page);
  assert.equal(rows.length, MAX_QUESTIONS);
  assert.deepEqual(rows.map((row) => row.includes(' hidden')), rows.map((_, index) => index >= 3));
  for (const n of [1, 2, 20]) {
    assert.ok(page.includes(`<label for="field-question-${n}"><span class="question-number" aria-hidden="true">${n}</span><span class="visually-hidden">Question ${n}</span></label>`), `label ${n}`);
    assert.match(page, new RegExp(`<input type="text" class="question-text" id="field-question-${n}" name="question-${n}" value=""`));
    assert.match(page, new RegExp(`<select class="question-required" id="field-required-${n}" name="required-${n}"`));
  }
  assert.match(page, /<button type="button" class="button-secondary" data-testid="new-question-add" hidden>\+ Add a question<\/button>/);
  assert.ok(page.indexOf('take-part-choice') < page.indexOf('new-question-list'), 'questions come after the take-part choice');
  assert.ok(page.indexOf('new-question-list') < page.indexOf('create-event-button'), 'and before the button');
});

test('creating the event saves the typed questions in order and skips blank rows', async () => {
  const response = await postForm(`${app.mainUrl}/events`, {
    ...VALID,
    'question-1': 'Favourite colour?',
    'required-1': 'required',
    'question-2': '',
    'required-2': 'required',
    'question-3': '  Any allergies?  ',
    'required-3': 'optional'
  });
  assert.equal(response.status, 303);
  assert.deepEqual(storedQuestions(), [
    { text: 'Favourite colour?', required: 1, position: 1 },
    { text: 'Any allergies?', required: 0, position: 2 }
  ]);
  const organizer = await (await fetch(`${app.mainUrl}${response.headers.get('location')}`)).text();
  assert.ok(organizer.includes('value="Favourite colour?"'), 'the organizer page lists them');
});

test('no question rows at all still creates the event with no questions', async () => {
  const response = await postForm(`${app.mainUrl}/events`, VALID);
  assert.equal(response.status, 303);
  assert.deepEqual(storedQuestions(), []);
});

test('rows past 20 are ignored', async () => {
  const response = await postForm(`${app.mainUrl}/events`, { ...VALID, 'question-21': 'Sneaky extra?' });
  assert.equal(response.status, 303);
  assert.deepEqual(storedQuestions(), []);
});

test('a too-long question refuses the form, creates nothing and keeps every typed row', async () => {
  const long = 'x'.repeat(201);
  const response = await postForm(`${app.mainUrl}/events`, {
    ...VALID,
    name: '',
    'question-1': 'Favourite <b>colour</b>?',
    'required-1': 'optional',
    'question-4': long
  });
  assert.equal(response.status, 400);
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM event').n, 0);
  assert.deepEqual(storedQuestions(), []);
  const page = await response.text();
  assert.ok(page.includes('<a href="#field-name">Error: Enter an event name.</a>'), 'the event errors still show');
  assert.ok(page.includes('<a href="#field-question-4">Error: Questions can be up to 200 characters.</a>'));
  assert.ok(page.includes('value="Favourite &lt;b&gt;colour&lt;/b&gt;?"'), 'typed text comes back as plain text');
  assert.match(page, /id="field-required-1" name="required-1"[^>]*>\s*<option value="required">Required<\/option>\s*<option value="optional" selected>Optional<\/option>/);
  assert.ok(page.includes(`value="${long}"`));
  assert.match(page, /id="field-question-4"[^>]*aria-describedby="error-question-4" aria-invalid="true"/);
  const rows = rowsOf(page);
  assert.deepEqual(rows.map((row) => row.includes(' hidden')).slice(0, 5), [false, false, false, false, true], 'rows up to the last typed one show');
});

// Owner request 2026-12-24: a second event is allowed; its questions are its own.
test('a second event gets its own questions, and the first keeps none', async () => {
  await postForm(`${app.mainUrl}/events`, VALID);
  const response = await postForm(`${app.mainUrl}/events`, { ...VALID, name: 'Second party', 'question-1': 'Second try?' });
  assert.equal(response.status, 303);
  const rows = app.store.all('SELECT e.name, q.text FROM question q JOIN event e ON e.event_id = q.event_id').map((row) => ({ ...row }));
  assert.deepEqual(rows, [{ name: 'Second party', text: 'Second try?' }]);
});
