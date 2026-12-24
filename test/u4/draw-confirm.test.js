// W2, W3 "Start the draw?" (US4.2; BR2.1-BR2.3, NFR1.2; AC4.2.1, AC4.2.2):
// the S2 dialog with the missing-answers warning, and the no-script page at
// GET /o/{organizerSecret}/draw, which never draws.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { startTestApp, createEventVia, seedGuests, seedQuestions, organizerUrl, organizerPath, drawUrl, postDraw, matchCount, decode } from './helpers.js';

const BODY_3 = "3 people will each get someone to buy for. After this, nobody can join, edit or withdraw, the expectations and questions are locked, and the draw can't be redone.";
const ONE_MISSING = "1 person hasn't answered every required question. Their giver will see (No answer).";
const TWO_MISSING = "2 people haven't answered every required question. Their givers will see (No answer).";
const NAMES = ['Ana Alpha', 'Ben Bravo', 'Cy Charlie'];

let app;
let guestIds;
beforeEach(async () => {
  app = await startTestApp();
  await createEventVia(app);
});
afterEach(async () => {
  await app.close();
});

const addGuests = (names = NAMES) => {
  guestIds = seedGuests(app.store, names.map((name) => ({ name })));
  return guestIds;
};
const answer = (guestId, questionId, text) =>
  app.store.run('INSERT INTO answer (answer_id, guest_id, question_id, text) VALUES (?, ?, ?, ?)', randomBytes(16).toString('base64url'), guestId, questionId, text);
const text = async (url) => decode(await (await fetch(url)).text());

// The S2 dialog: from its opening tag to its end.
function drawDialog(page) {
  const found = page.match(/<dialog[^>]*data-testid="start-draw-dialog"[\s\S]*?<\/dialog>/);
  assert.ok(found, 'S2 holds the Start the draw? dialog');
  return found[0];
}

test('S2 holds a "Start the draw?" dialog with the C-04 text, Cancel, Start the draw and a form posting to the draw address (AC4.2.1, BR2.1)', async () => {
  addGuests();
  const dialog = drawDialog(await text(organizerUrl(app)));
  assert.match(dialog, /aria-labelledby="start-draw-title"/);
  assert.match(dialog, /<h2 id="start-draw-title">Start the draw\?<\/h2>/);
  assert.ok(dialog.includes(BODY_3));
  assert.match(dialog, new RegExp(`<form method="post" action="${organizerPath(app.store)}/draw" data-testid="start-draw-dialog-form">`));
  assert.match(dialog, /data-testid="start-draw-dialog-cancel">Cancel</);
  assert.match(dialog, /data-testid="start-draw-dialog-confirm">Start the draw</);
  assert.ok(!dialog.includes('haven\'t answered'), 'no warning when nobody is missing an answer');
  assert.ok(!dialog.includes('data-testid="start-draw-dialog-missing"'));
});

test('with two people missing a required answer, the dialog and the no-script page say so, with no names (BR2.2, NFR1.2)', async () => {
  const [ana] = addGuests();
  const [hobbies] = seedQuestions(app.store, [{ text: 'Hobbies?', required: true }]);
  answer(ana, hobbies, 'Chess');
  const dialog = drawDialog(await text(organizerUrl(app)));
  assert.match(dialog, new RegExp(`data-testid="start-draw-dialog-missing">${TWO_MISSING.replace(/[().?]/g, '\\$&')}<`));
  const confirm = await text(drawUrl(app));
  assert.ok(confirm.includes(TWO_MISSING));
  for (const name of NAMES) {
    assert.ok(!dialog.includes(name), `no ${name} in the dialog`);
    assert.ok(!confirm.includes(name), `no ${name} on the confirmation page`);
  }
});

test('with one person missing a required answer, the singular sentence (BR2.2)', async () => {
  const [ana, ben] = addGuests();
  const [hobbies] = seedQuestions(app.store, [{ text: 'Hobbies?', required: true }]);
  answer(ana, hobbies, 'Chess');
  answer(ben, hobbies, 'Golf');
  assert.ok(drawDialog(await text(organizerUrl(app))).includes(ONE_MISSING));
  assert.ok((await text(drawUrl(app))).includes(ONE_MISSING));
});

test('GET /o/{secret}/draw shows the confirmation page: heading, text, a submit button posting to the draw and Cancel back to S2 (BR2.3)', async () => {
  addGuests();
  const response = await fetch(drawUrl(app));
  assert.equal(response.status, 200);
  const page = decode(await response.text());
  const path = organizerPath(app.store);
  assert.match(page, /<title>Start the draw\? — Secret Santa<\/title>/);
  assert.match(page, /<h1>Start the draw\?<\/h1>/);
  assert.match(page, /data-testid="draw-confirm-text">3 people will each get someone to buy for\./);
  assert.ok(!page.includes('data-testid="draw-confirm-missing"'));
  assert.match(page, new RegExp(`<form method="post" action="${path}/draw" data-testid="draw-confirm-form">`));
  assert.match(page, /<button type="submit"[^>]*data-testid="draw-confirm-button">Start the draw<\/button>/);
  assert.match(page, new RegExp(`<a class="button-secondary" href="${path}" data-testid="draw-confirm-cancel">Cancel</a>`));
  assert.equal(matchCount(app), 0, 'opening the page never draws');
  assert.equal(app.store.get('SELECT status FROM event').status, 'open');
});

test('the confirmation page\'s button posts the draw (W3 step 2)', async () => {
  addGuests();
  await fetch(drawUrl(app));
  assert.equal((await postDraw(app)).status, 303);
  assert.equal(matchCount(app), 3);
});

test('GET /o/{secret}/draw with 2 people shows S2 too-few and never draws (BR2.3, BR1.1)', async () => {
  addGuests(['Ana Alpha', 'Ben Bravo']);
  const response = await fetch(drawUrl(app));
  assert.equal(response.status, 200);
  const page = decode(await response.text());
  assert.match(page, /data-testid="draw-status">At least 3 people must join first</);
  assert.match(page, /Who has joined: 2 people/);
  assert.ok(!page.includes('data-testid="draw-confirm-form"'));
  assert.equal(matchCount(app), 0);
});

test('GET /o/{secret}/draw once drawn shows the locked S2 and draws nothing more (BR2.3, BR3.3)', async () => {
  addGuests();
  await postDraw(app);
  const before = matchCount(app);
  const response = await fetch(drawUrl(app));
  assert.equal(response.status, 200);
  const page = decode(await response.text());
  assert.match(page, /data-testid="draw-status">The draw has started\. Everything is locked\.</);
  assert.ok(!page.includes('data-testid="start-draw-button"'));
  assert.ok(!page.includes('data-testid="draw-confirm-form"'));
  assert.equal(matchCount(app), before);
});
