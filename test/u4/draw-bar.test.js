// W1 the S2 draw bar (US4.1; BR1.1, BR4.1, C-07; AC4.1.1, AC4.1.2, NFR4.1):
// too-few, ready and its place as the last element of <main>.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, createEventVia, seedGuests, organizerUrl, organizerPath } from './helpers.js';

let app;
beforeEach(async () => {
  app = await startTestApp();
  await createEventVia(app);
});
afterEach(async () => {
  await app.close();
});

const addGuests = (count) => seedGuests(app.store, Array.from({ length: count }, (_, index) => ({ name: `Guest ${index}` })));
const organizerPage = async () => (await fetch(organizerUrl(app))).text();

// The bar: from its opening tag to </main>.
function drawBar(page) {
  const start = page.indexOf('<section class="draw-bar"');
  assert.ok(start >= 0, 'the page has a draw bar');
  return page.slice(start, page.indexOf('</main>'));
}

test('with 0, 1 and 2 people: "At least 3 people must join first" in a status paragraph and a disabled Start the draw tied to it, with no form (AC4.1.1, NFR4.1)', async () => {
  for (const added of [0, 1, 1]) {
    addGuests(added);
    const bar = drawBar(await organizerPage());
    const count = app.store.get('SELECT COUNT(*) AS n FROM guest').n;
    assert.match(bar, /<p id="draw-status"[^>]*role="status"[^>]*data-testid="draw-status">At least 3 people must join first<\/p>/, `${count} people`);
    assert.match(bar, /<button type="button"[^>]*disabled aria-describedby="draw-status" data-testid="start-draw-button">Start the draw<\/button>/, `${count} people`);
    assert.ok(!bar.includes('<form'), `${count} people: no form`);
    assert.ok(!bar.includes('/draw"'), `${count} people: no draw address`);
  }
});

test('with 3 people: "3 people are in." and a Start the draw link to the draw address (AC4.1.2)', async () => {
  addGuests(3);
  const bar = drawBar(await organizerPage());
  assert.match(bar, /role="status"[^>]*data-testid="draw-status">3 people are in\.<\/p>/);
  assert.match(bar, new RegExp(`<a class="button-primary" href="${organizerPath(app.store)}/draw" data-testid="start-draw-button">Start the draw</a>`));
  assert.ok(!bar.includes('disabled'));
});

test('with 20 people: "20 people are in." (AC4.1.2)', async () => {
  addGuests(20);
  assert.match(drawBar(await organizerPage()), /data-testid="draw-status">20 people are in\.<\/p>/);
});

test('a withdrawal back to 2 people turns the bar back to too-few (state TooFew ← Ready)', async () => {
  const [first] = addGuests(3);
  assert.match(drawBar(await organizerPage()), /3 people are in\./);
  app.store.run('DELETE FROM guest WHERE guest_id = ?', first);
  assert.match(drawBar(await organizerPage()), /At least 3 people must join first/);
});

test('the bar is the last element of <main>, labelled "Draw", and <main> carries page-main--draw-bar (BR4.1, A7, NFR5.1)', async () => {
  addGuests(3);
  const page = await organizerPage();
  const bar = drawBar(page);
  assert.ok(bar.trimEnd().endsWith('</section>'), 'nothing after the bar inside <main>');
  assert.equal(bar.split('<section').length, 2, 'no other section after the bar');
  assert.match(bar, /^<section class="draw-bar" aria-label="Draw"/);
  assert.match(page, /<main id="main" class="page-main page-main--draw-bar" tabindex="-1">/);
});

test('other pages keep the plain <main> class (render.js mainClass is optional)', async () => {
  const page = await (await fetch(`${app.mainUrl}/e/${app.store.get('SELECT event_id FROM event').event_id}`)).text();
  assert.match(page, /<main id="main" class="page-main" tabindex="-1">/);
});
