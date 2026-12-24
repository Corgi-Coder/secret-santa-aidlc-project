// W5 Take part and the organizer's entry (US1.7, AC1.7.1-AC1.7.3, BR4.1-
// BR4.3, ADR-006, NFR10.3).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, createEventVia, currentEventId, joinVia, postForm, saveJson, seedQuestions } from './helpers.js';

let app;
let organizerPath;
let eventId;
beforeEach(async () => {
  app = await startTestApp();
  organizerPath = await createEventVia(app, { takingPart: 'no' });
  eventId = currentEventId(app.store);
});
afterEach(async () => {
  await app.close();
});

const decode = (page) => page.replaceAll('&#39;', "'");
const organizerPage = async () => decode(await (await fetch(`${app.mainUrl}${organizerPath}`)).text());
const choose = (takingPart) => saveJson(`${app.mainUrl}${organizerPath}/take-part`, 'PUT', { takingPart });
const statusText = (page) => page.match(/data-testid="take-part-status-text"[^>]*>([^<]*)</)?.[1];
const joinLinkShown = (page) => /<a[^>]*data-testid="organizer-join-link"(?![^>]*hidden)[^>]*>Join from the event page<\/a>/.test(page);
const joinAsOrganizer = (fields) => postForm(`${app.mainUrl}${organizerPath}/join`, fields);

test('Yes and not joined: "You haven\'t joined yet." with the organizer-mode join link (AC1.7.1)', async () => {
  const response = await choose(true);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { takingPart: true, joined: false });
  const page = await organizerPage();
  assert.match(page, /data-testid="take-part-yes"[^>]*checked|checked[^>]*data-testid="take-part-yes"/);
  assert.equal(statusText(page), "You haven't joined yet.");
  assert.ok(joinLinkShown(page));
  assert.ok(page.includes(`href="${organizerPath}/join"`));
});

test('No and never joined: nothing more is said', async () => {
  const page = await organizerPage();
  assert.equal(statusText(page), '');
  assert.ok(!joinLinkShown(page));
});

test('the organizer-mode join shows the S3 form with the note, then S4; S2 says "You have joined." (AC1.7.2, BR4.2)', async () => {
  const [questionId] = seedQuestions(app.store, [{ text: 'Hobbies?', required: true }]);
  const form = decode(await (await fetch(`${app.mainUrl}${organizerPath}/join`)).text());
  assert.ok(form.includes("Join here so your organizer page knows it's you."));
  assert.ok(form.includes(`action="${organizerPath}/join"`));
  assert.ok(form.includes('>Hobbies?</label>'));
  const response = await joinAsOrganizer({ name: 'Olga Organizer', email: 'olga@example.com', [`answer-${questionId}`]: 'Chess' });
  assert.equal(response.status, 303);
  assert.match(response.headers.get('location'), /^\/p\/[A-Za-z0-9_-]{22}\/welcome$/);
  const welcome = decode(await (await fetch(`${app.mainUrl}${response.headers.get('location')}`)).text());
  assert.ok(welcome.includes("You're in, Olga Organizer!"));
  const stored = app.store.get('SELECT is_organizer FROM guest');
  assert.equal(stored.is_organizer, 1);
  assert.equal(app.store.get('SELECT organizer_takes_part FROM event').organizer_takes_part, 1, 'Yes even though the choice was No');
  const page = await organizerPage();
  assert.equal(statusText(page), 'You have joined.');
  assert.ok(!joinLinkShown(page));
});

test('a second organizer-mode join goes back to S2 and adds no one (NFR10.3)', async () => {
  await joinAsOrganizer({ name: 'Olga', email: 'olga@example.com' });
  const again = await fetch(`${app.mainUrl}${organizerPath}/join`, { redirect: 'manual' });
  assert.equal(again.status, 303);
  assert.equal(again.headers.get('location'), organizerPath);
  const post = await joinAsOrganizer({ name: 'Olga Two', email: 'olga2@example.com' });
  assert.equal(post.status, 303);
  assert.equal(post.headers.get('location'), organizerPath);
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM guest').n, 1);
});

test('an invalid organizer-mode join re-shows the form with messages (BR4.2 "every join rule")', async () => {
  const response = await joinAsOrganizer({ name: '', email: 'not-an-email' });
  assert.equal(response.status, 400);
  const page = decode(await response.text());
  assert.ok(page.includes('Error: Enter your name.'));
  assert.ok(page.includes("Join here so your organizer page knows it's you."));
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM guest').n, 0);
});

test('No after joining removes the entry, answers and personal link (AC1.7.2, BR4.1)', async () => {
  const [questionId] = seedQuestions(app.store, [{ text: 'Hobbies?', required: true }]);
  const welcome = (await joinAsOrganizer({ name: 'Olga', email: 'olga@example.com', [`answer-${questionId}`]: 'Chess' })).headers.get('location');
  const response = await choose(false);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { takingPart: false, joined: false });
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM guest').n, 0);
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM answer').n, 0);
  assert.equal(app.store.get('SELECT organizer_takes_part FROM event').organizer_takes_part, 0);
  // U3 BR3.3: every removed marker shows S7b, so the old link no longer
  // shows S7a; it still opens no entry.
  const oldLink = await fetch(`${app.mainUrl}${welcome.replace(/\/welcome$/, '')}`);
  assert.equal(oldLink.status, 200);
  const oldPage = decode(await oldLink.text());
  assert.ok(oldPage.includes('This entry was removed.'), 'the old personal link shows S7b');
  assert.ok(!oldPage.includes('Olga'), 'and opens no entry');
  assert.equal(app.store.get("SELECT COUNT(*) AS n FROM link_secret WHERE kind = 'removed'").n, 1);
});

test('joining through the public event link never marks the organizer (ADR-006)', async () => {
  await choose(true);
  await joinVia(app, eventId, { name: 'Olga', email: 'olga@example.com' });
  assert.equal(app.store.get('SELECT is_organizer FROM guest').is_organizer, 0);
  assert.equal(statusText(await organizerPage()), "You haven't joined yet.");
});

test('after the draw the radios are gone, the joined state shows, and changes answer 409 (AC1.7.3, BR6.1)', async () => {
  await joinAsOrganizer({ name: 'Olga', email: 'olga@example.com' });
  await joinVia(app, eventId, { name: 'Ben', email: 'ben@example.com' });
  await joinVia(app, eventId, { name: 'Cy', email: 'cy@example.com' }); // U4 BR1.1: at least 3
  await postForm(`${app.mainUrl}${organizerPath}/draw`, {});
  const page = await organizerPage();
  assert.ok(!page.includes('data-testid="take-part-yes"'));
  assert.match(page, /data-testid="take-part-locked"[^>]*>You joined and are in the draw\.</);
  const response = await choose(false);
  assert.equal(response.status, 409);
  assert.equal((await response.json()).reason, 'drawn');
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM guest').n, 3);
  const getJoin = await fetch(`${app.mainUrl}${organizerPath}/join`, { redirect: 'manual' });
  assert.equal(getJoin.status, 303);
  assert.equal(getJoin.headers.get('location'), organizerPath);
});

test('Yes but never joined, then the draw: "You\'re not in the draw."; a late organizer join answers 409 with S2', async () => {
  await choose(true);
  await joinVia(app, eventId, { name: 'Ana', email: 'ana@example.com' });
  await joinVia(app, eventId, { name: 'Ben', email: 'ben@example.com' });
  await joinVia(app, eventId, { name: 'Cy', email: 'cy@example.com' }); // U4 BR1.1: at least 3
  await postForm(`${app.mainUrl}${organizerPath}/draw`, {});
  assert.match(await organizerPage(), /data-testid="take-part-locked"[^>]*>You're not in the draw\.</);
  const late = await joinAsOrganizer({ name: 'Olga', email: 'olga@example.com' });
  assert.equal(late.status, 409);
  assert.ok(decode(await late.text()).includes('The draw has started. Everything is locked.'));
});
