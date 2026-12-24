// The live update's choice logic, pure (BR5.1, NFR9.1, NFR12.2;
// performance-design.md "The live update"). planLiveUpdate compares the
// server HTML the page last took for each part with the new answer's, and
// says per part `replace`, `skip` or `keep`, plus whether to reload.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planLiveUpdate, LIVE_PARTS } from '../../public/site.js';

const baseline = {
  'who-joined': '<section data-live-part="who-joined">Who has joined: 2 people</section>',
  'lost-link': '<section data-live-part="lost-link"><ol>2 rows</ol></section>',
  'draw-bar': '<section data-live-part="draw-bar" data-draw-state="too-few">Need 3</section>'
};
const plan = (overrides) => planLiveUpdate({ baseline, next: { ...baseline }, focusInside: null, dialogOpen: false, drawnNow: false, ...overrides });

test('the three parts are who-joined, lost-link and draw-bar (BR5.1)', () => {
  assert.deepEqual(LIVE_PARTS, ['who-joined', 'lost-link', 'draw-bar']);
});

test('an unchanged answer keeps every part and does not reload (BR5.1)', () => {
  assert.deepEqual(plan({}), { 'who-joined': 'keep', 'lost-link': 'keep', 'draw-bar': 'keep', reload: false });
});

test('a changed part is replaced; the others are kept (BR5.1)', () => {
  const next = { ...baseline, 'who-joined': baseline['who-joined'].replace('2 people', '3 people'), 'lost-link': baseline['lost-link'].replace('2 rows', '3 rows') };
  assert.deepEqual(plan({ next }), { 'who-joined': 'replace', 'lost-link': 'replace', 'draw-bar': 'keep', reload: false });
});

test('a changed draw bar with focus inside it, or with its dialog open, is skipped (BR5.1)', () => {
  const next = { ...baseline, 'draw-bar': '<section data-live-part="draw-bar" data-draw-state="ready">Ready</section>' };
  assert.equal(plan({ next })['draw-bar'], 'replace');
  assert.equal(plan({ next, focusInside: 'draw-bar' })['draw-bar'], 'skip');
  assert.equal(plan({ next, dialogOpen: true })['draw-bar'], 'skip');
  assert.equal(plan({ focusInside: 'draw-bar' })['draw-bar'], 'keep', 'unchanged stays keep');
});

test('a changed "Lost a link?" with focus inside it is still replaced, since focus is restored (BR5.1)', () => {
  const next = { ...baseline, 'lost-link': baseline['lost-link'].replace('2 rows', '1 row') };
  assert.equal(plan({ next, focusInside: 'lost-link' })['lost-link'], 'replace');
  assert.equal(plan({ next, dialogOpen: true })['lost-link'], 'replace', 'the draw dialog does not hold it back');
});

test('a part missing from the answer is kept; an answer with no parts changes nothing (NFR9.1)', () => {
  const next = { 'who-joined': baseline['who-joined'].replace('2', '5') };
  assert.deepEqual(plan({ next }), { 'who-joined': 'replace', 'lost-link': 'keep', 'draw-bar': 'keep', reload: false });
  assert.deepEqual(plan({ next: {} }), { 'who-joined': 'keep', 'lost-link': 'keep', 'draw-bar': 'keep', reload: false });
  assert.deepEqual(plan({ next: { 'who-joined': null, 'lost-link': 42 } }), { 'who-joined': 'keep', 'lost-link': 'keep', 'draw-bar': 'keep', reload: false });
});

test('an answer showing the drawn bar while the page is not drawn reloads (BR5.1)', () => {
  const next = { ...baseline, 'draw-bar': '<section data-live-part="draw-bar" data-draw-state="locked">Locked</section>', drawn: true };
  const result = plan({ next });
  assert.equal(result.reload, true);
  assert.equal(plan({ next, focusInside: 'draw-bar', dialogOpen: true }).reload, true, 'even with the dialog open');
  assert.equal(plan({ next, drawnNow: true }).reload, false, 'already drawn: no reload loop');
});

test('planLiveUpdate reads nothing but its arguments and changes none of them (NFR12.2)', () => {
  const frozen = Object.freeze({ ...baseline });
  const next = Object.freeze({ ...baseline, 'who-joined': 'x' });
  assert.doesNotThrow(() => planLiveUpdate({ baseline: frozen, next, focusInside: null, dialogOpen: false, drawnNow: false }));
  assert.deepEqual(frozen, baseline);
});
