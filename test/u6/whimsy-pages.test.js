// The whimsical touches in the served pages (owner request 2026-12-23): the
// countdown band, the snowman mascot, Santa code names before the draw, the
// joined count the mascot watches and the wrapped gift on S6.
import { escapeHtml } from '../../src/pages/render.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp, createEventVia, joinAs, guestIds, organizerHtml, postDraw, secretOf } from '../u5/helpers.js';
import { entryUrl } from '../u3/helpers.js';
import { layout } from '../../src/pages/render.js';
import { codeName, christmasCountdown } from '../../src/logic/whimsy.js';
import { NOT_FOUND_PAGE } from '../../src/pages/not-found.js';

test('layout shows the countdown band for the day it is given, and none when told no day', () => {
  const page = layout({ title: 'T', body: 'x', today: new Date(2026, 11, 23) });
  assert.match(page, /<p class="countdown" data-testid="countdown"><span aria-hidden="true">🎄<\/span> 2 sleeps until Christmas!<\/p>/);
  assert.ok(!layout({ title: 'T', body: 'x', today: new Date(2026, 6, 4) }).includes('data-testid="countdown"'));
  assert.ok(!layout({ title: 'T', body: 'x', today: null }).includes('data-testid="countdown"'));
});

test('the pages built once at start carry no countdown, so it never goes stale', () => {
  assert.ok(!NOT_FOUND_PAGE.includes('data-testid="countdown"'));
});

test('every page has the snowman mascot, hidden from screen readers', () => {
  const page = layout({ title: 'T', body: 'x', today: null });
  assert.match(page, /<div class="mascot" aria-hidden="true" data-testid="mascot"><span class="mascot-bubble">Ho ho ho! Someone new joined!<\/span><span class="mascot-snowman">⛄<\/span><\/div>\n<\/body>/);
});

test('the served pages follow today\'s countdown', async () => {
  const app = await startTestApp();
  try {
    const text = await (await fetch(`${app.mainUrl}/`)).text();
    const expected = christmasCountdown(new Date());
    assert.equal(text.includes('data-testid="countdown"'), expected !== null);
    if (expected) {
      assert.ok(text.includes(escapeHtml(expected))); // "it's" on Christmas Eve is escaped
    }
  } finally {
    await app.close();
  }
});

test('the welcome page and the entry page show the guest\'s Santa code name', async () => {
  const app = await startTestApp();
  try {
    await createEventVia(app);
    const path = await joinAs(app, { name: 'Ana', email: 'ana@example.com' });
    const [anaId] = guestIds(app);
    const name = codeName(anaId);
    const welcome = await (await fetch(`${app.mainUrl}${path}/welcome`)).text();
    const entry = await (await fetch(entryUrl(app, secretOf(path)))).text();
    for (const page of [welcome, entry]) {
      assert.ok(page.includes(`<p class="code-name" data-testid="code-name">Your Santa code name: <strong>${name}</strong></p>`), 'code name line');
    }
  } finally {
    await app.close();
  }
});

test('Who has joined carries the joined count for the mascot', async () => {
  const app = await startTestApp();
  try {
    await createEventVia(app);
    assert.match((await organizerHtml(app)).text, /<div class="who-joined" data-live-part="who-joined" data-joined-count="0">/);
    await joinAs(app, { name: 'Ana', email: 'ana@example.com' });
    await joinAs(app, { name: 'Bo', email: 'bo@example.com' });
    assert.match((await organizerHtml(app)).text, /data-joined-count="2"/);
  } finally {
    await app.close();
  }
});

test('the match page has a wrapped gift (shown by the script) before the match itself', async () => {
  const app = await startTestApp();
  try {
    await createEventVia(app);
    const paths = [];
    for (const [name, email] of [['Ana', 'ana@example.com'], ['Bo', 'bo@example.com'], ['Cy', 'cy@example.com']]) {
      paths.push(await joinAs(app, { name, email }));
    }
    assert.equal((await postDraw(app)).status, 303);
    const page = await (await fetch(entryUrl(app, secretOf(paths[0])))).text();
    const unwrapAt = page.indexOf('data-testid="unwrap"');
    const revealAt = page.indexOf('data-testid="match-reveal"');
    assert.ok(unwrapAt > 0 && revealAt > unwrapAt, 'the gift comes first');
    assert.match(page, /<div class="unwrap" data-testid="unwrap" hidden>/, 'hidden until the script shows it, so no-script guests see the match');
    assert.match(page, /<button type="button" class="gift-box" data-testid="unwrap-button">/);
    assert.match(page, /<input type="checkbox" id="jingle-toggle" data-testid="jingle-toggle">/, 'the jingle is off by default');
    assert.match(page, /<label for="jingle-toggle">Play a jingle when I unwrap<\/label>/);
    assert.match(page, /<div class="match-reveal" data-testid="match-reveal">\n<h1 tabindex="-1">You are buying for: /);
  } finally {
    await app.close();
  }
});
