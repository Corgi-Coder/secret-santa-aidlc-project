// Demo mode (owner request 2026-12-24): with SANTA_DEMO=on the app runs a
// public demo. It seeds a sample event with questions and five fake guests
// at start and every hour, shows a banner on every page, opens on a
// landing page, and offers stable /demo/ links to the current secrets.
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadSettings, SettingsError } from '../../src/settings.js';
import { openStore } from '../../src/store.js';
import { createApp } from '../../src/server.js';
import { createLog } from '../../src/log.js';
import { createSecureRandom } from '../../src/random.js';
import { DEMO_RESET_MS, DEMO_GUESTS, DEMO_EVENT } from '../../src/demo.js';
import { postForm } from '../u1/helpers/index.js';

const BASE = { SANTA_BASE_URL: 'https://demo.example.test' };

test('SANTA_DEMO=on turns demo mode on; unset or off leaves it off', () => {
  assert.equal(loadSettings({ ...BASE, SANTA_DEMO: 'on' }).demo, true);
  assert.equal(loadSettings({ ...BASE, SANTA_DEMO: 'off' }).demo, false);
  assert.equal(loadSettings(BASE).demo, false);
  assert.throws(() => loadSettings({ ...BASE, SANTA_DEMO: 'yes' }), (error) =>
    error instanceof SettingsError && error.message === 'SANTA_DEMO must be "on" or "off" (got "yes").');
});

function fakeTimers() {
  return {
    intervals: [],
    setInterval(fn, ms) {
      const handle = { fn, ms, cleared: false, unref() { this.unrefed = true; return this; } };
      this.intervals.push(handle);
      return handle;
    },
    clearInterval(handle) {
      handle.cleared = true;
    }
  };
}

async function startDemo({ demo = true } = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'santa-u8-'));
  const settings = {
    baseUrl: 'http://santa.example.test',
    host: '127.0.0.1',
    port: 0,
    hostPort: 0,
    demo,
    dbPath: join(dir, 'santa.db'),
    logPath: join(dir, 'errors.log'),
    backupDir: join(dir, 'backups')
  };
  await mkdir(settings.backupDir, { recursive: true });
  const store = openStore(settings.dbPath);
  const timers = fakeTimers();
  const app = createApp({ settings, store, random: createSecureRandom(), log: createLog(settings.logPath), timers });
  const urls = await app.listen();
  return {
    ...urls,
    store,
    timers,
    app,
    async close() {
      await app.close();
      store.close();
      await rm(dir, { recursive: true, force: true, maxRetries: 5 });
    }
  };
}

const get = (url) => fetch(url, { redirect: 'manual' });
const counts = (store) => ({
  events: store.get('SELECT COUNT(*) AS n FROM event').n,
  questions: store.get('SELECT COUNT(*) AS n FROM question').n,
  guests: store.get('SELECT COUNT(*) AS n FROM guest').n,
  answers: store.get('SELECT COUNT(*) AS n FROM answer').n,
  matches: store.get('SELECT COUNT(*) AS n FROM "match"').n
});

let app;
afterEach(async () => {
  await app?.close();
  app = undefined;
});

test('at start the demo seeds the sample event, its questions and five fake guests', async () => {
  app = await startDemo();
  const event = app.store.get('SELECT name, gift_expectations, organizer_takes_part, status FROM event');
  assert.deepEqual({ ...event }, { name: DEMO_EVENT.name, gift_expectations: DEMO_EVENT.giftExpectations, organizer_takes_part: 0, status: 'open' });
  assert.deepEqual(counts(app.store), { events: 1, questions: 3, guests: 5, answers: 15, matches: 0 });
  const names = app.store.all('SELECT name, email FROM guest ORDER BY name').map((row) => ({ ...row }));
  assert.equal(names.length, DEMO_GUESTS.length);
  for (const guest of names) {
    assert.match(guest.email, /@example\.com$/, 'only made-up addresses');
  }
});

test('the reset runs every hour, and only in demo mode', async () => {
  app = await startDemo();
  assert.equal(DEMO_RESET_MS, 60 * 60 * 1000);
  // Owner request 2026-12-24: the hourly event cleanup runs beside it.
  assert.equal(app.timers.intervals.length, 2);
  for (const handle of app.timers.intervals) {
    assert.equal(handle.ms, DEMO_RESET_MS);
    assert.equal(handle.unrefed, true, 'never keeps the process alive by itself');
  }
  await app.close();
  assert.ok(app.timers.intervals.every((handle) => handle.cleared));
  app = await startDemo({ demo: false });
  assert.equal(app.timers.intervals.length, 1, 'only the cleanup');
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM event').n, 0, 'no sample data outside demo mode');
});

test('a reset puts everything back after a visitor ran the draw, with fresh links', async () => {
  app = await startDemo();
  const oldOrganizer = (await get(`${app.mainUrl}/demo/organizer`)).headers.get('location');
  await postForm(`${app.mainUrl}${oldOrganizer}/draw`, {});
  assert.equal(counts(app.store).matches, 5);
  app.timers.intervals[0].fn();
  assert.deepEqual(counts(app.store), { events: 1, questions: 3, guests: 5, answers: 15, matches: 0 });
  const newOrganizer = (await get(`${app.mainUrl}/demo/organizer`)).headers.get('location');
  assert.notEqual(newOrganizer, oldOrganizer);
  assert.equal((await get(`${app.mainUrl}${oldOrganizer}`)).status, 404, 'old links stop working');
  assert.equal((await get(`${app.mainUrl}${newOrganizer}`)).status, 200);
});

test('the /demo/ links lead to the organizer page, the event page and a sample guest', async () => {
  app = await startDemo();
  const organizer = await get(`${app.mainUrl}/demo/organizer`);
  assert.equal(organizer.status, 303);
  assert.match(organizer.headers.get('location'), /^\/o\/[A-Za-z0-9_-]{22}$/);
  const join = await get(`${app.mainUrl}/demo/join`);
  assert.match(join.headers.get('location'), /^\/e\/[A-Za-z0-9_-]{22}$/);
  const guest = await get(`${app.mainUrl}/demo/guest`);
  assert.match(guest.headers.get('location'), /^\/p\/[A-Za-z0-9_-]{22}$/);
  const guestPage = await (await fetch(`${app.mainUrl}${guest.headers.get('location')}`)).text();
  assert.ok(guestPage.includes(DEMO_GUESTS[0].name));
});

test('after a visitor deletes the event, the /demo/ links go to the start page', async () => {
  app = await startDemo();
  const organizer = (await get(`${app.mainUrl}/demo/organizer`)).headers.get('location');
  await postForm(`${app.mainUrl}${organizer}/delete`, {});
  for (const path of ['/demo/organizer', '/demo/join', '/demo/guest']) {
    const response = await get(`${app.mainUrl}${path}`);
    assert.equal(response.status, 303);
    assert.equal(response.headers.get('location'), '/');
  }
});

test('the start page explains the demo and links to each side', async () => {
  app = await startDemo();
  const page = (await (await fetch(`${app.mainUrl}/`)).text()).replaceAll('&#39;', "'");
  assert.match(page, /<h1[^>]*>Try the Secret Santa app<\/h1>/);
  for (const href of ['/demo/organizer', '/demo/join', '/demo/guest']) {
    assert.ok(page.includes(`href="${href}"`), `links to ${href}`);
  }
  assert.ok(page.includes('Five sample guests have already joined'));
});

test('every page carries the demo banner, and pages outside demo mode do not', async () => {
  app = await startDemo();
  const organizer = (await get(`${app.mainUrl}/demo/organizer`)).headers.get('location');
  const eventPath = (await get(`${app.mainUrl}/demo/join`)).headers.get('location');
  for (const path of ['/', organizer, eventPath, '/no-such-page']) {
    const page = (await (await fetch(`${app.mainUrl}${path}`)).text()).replaceAll('&#39;', "'");
    assert.match(page, /<\/header>\n<div class="demo-banner" role="note" data-testid="demo-banner">/, `banner on ${path}`);
    assert.ok(page.includes("Live demo: the sample event resets every hour and other events are removed after a day, so please don't enter real names or emails."));
  }
  await app.close();
  app = await startDemo({ demo: false });
  const plain = await (await fetch(`${app.mainUrl}/`)).text();
  assert.equal(plain.includes('demo-banner'), false);
  assert.equal((await get(`${app.mainUrl}/demo/organizer`)).status, 404);
});

// Owner request 2026-12-24 (several events): visitors may create their own
// events from /new; the hourly reset leaves them alone, and the cleanup
// removes them a day after they were made.
test('a visitor event survives the sample reset and is removed after a day', async () => {
  app = await startDemo();
  const form = await (await get(`${app.mainUrl}/new`)).text();
  assert.match(form, /data-testid="create-event-form"/);
  const created = await postForm(`${app.mainUrl}/events`, { name: 'Visitor Party', takingPart: 'no' });
  assert.equal(created.status, 303);
  const [reset, cleanup] = app.timers.intervals;
  reset.fn();
  assert.deepEqual(app.store.all('SELECT name FROM event ORDER BY name').map((row) => row.name), [DEMO_EVENT.name, 'Visitor Party']);
  cleanup.fn();
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM event').n, 2, 'too new to remove');
  const old = new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString();
  app.store.run("UPDATE event SET created_at = ? WHERE name = 'Visitor Party'", old);
  app.store.run('UPDATE event SET created_at = ? WHERE name = ?', old, DEMO_EVENT.name);
  cleanup.fn();
  assert.deepEqual(app.store.all('SELECT name FROM event').map((row) => row.name), [DEMO_EVENT.name], 'the sample event is never cleaned up');
});
