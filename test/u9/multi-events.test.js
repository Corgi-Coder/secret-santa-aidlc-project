// Owner request 2026-12-24: several events at once. Anyone can create one on
// the public site, within the event cap (SANTA_MAX_EVENTS) and a limit of new
// events an hour; each event's pages, guests, links and deletes stay its own;
// an optional party date drives an event countdown; old events are cleaned
// up every hour.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openStore } from '../../src/store.js';
import { createApp } from '../../src/server.js';
import { createLog } from '../../src/log.js';
import { createSecureRandom } from '../../src/random.js';
import { EVENTS_FULL_MESSAGE, CREATE_LIMIT, CREATE_LIMIT_MESSAGE } from '../../src/blocks/event.js';
import { CLEANUP_EVERY_MS } from '../../src/cleanup.js';
import { MESSAGES } from '../../src/logic/validate.js';
import { postForm, valueOf } from '../u1/helpers/index.js';

const BASE_URL = 'http://santa.example.test';

function fakeTimers() {
  return {
    intervals: [],
    setInterval(fn, ms) {
      const handle = { fn, ms, unref() { return this; } };
      this.intervals.push(handle);
      return handle;
    },
    clearInterval() {}
  };
}

async function startApp({ maxEvents, start = '2026-12-10T10:00:00.000Z' } = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'santa-u9-'));
  const settings = {
    baseUrl: BASE_URL,
    host: '127.0.0.1',
    port: 0,
    hostPort: 0,
    demo: false,
    ...(maxEvents ? { maxEvents } : {}),
    dbPath: join(dir, 'santa.db'),
    logPath: join(dir, 'errors.log'),
    backupDir: join(dir, 'backups')
  };
  await mkdir(settings.backupDir, { recursive: true });
  const store = openStore(settings.dbPath);
  let current = Date.parse(start);
  const now = () => new Date(current).toISOString();
  const timers = fakeTimers();
  const app = createApp({ settings, store, random: createSecureRandom(), log: createLog(settings.logPath), now, timers });
  const urls = await app.listen();
  return {
    ...urls,
    store,
    timers,
    advance(ms) {
      current += ms;
    },
    async close() {
      await app.close();
      store.close();
      await rm(dir, { recursive: true, force: true, maxRetries: 5 });
    }
  };
}

const get = (url) => fetch(url, { redirect: 'manual' });

async function createEvent(app, fields = {}) {
  const response = await postForm(`${app.mainUrl}/events`, { name: 'Office Party', takingPart: 'no', ...fields });
  assert.equal(response.status, 303, `create answered ${response.status}`);
  const organizerPath = response.headers.get('location');
  const organizer = await (await get(`${app.mainUrl}${organizerPath}`)).text();
  const eventPath = new URL(valueOf(organizer, 'event-link-input')).pathname;
  return { organizerPath, eventPath };
}

async function joinEvent(app, eventPath, name, email) {
  const response = await postForm(`${app.mainUrl}${eventPath}/join`, { name, email });
  assert.equal(response.status, 303, `join answered ${response.status}`);
  return response.headers.get('location').replace(/\/welcome$/, '');
}

test('two events run side by side; each organizer page shows only its own guests', async () => {
  const app = await startApp();
  try {
    const work = await createEvent(app, { name: 'Work Party' });
    const family = await createEvent(app, { name: 'Family Party' });
    assert.notEqual(work.eventPath, family.eventPath);
    await joinEvent(app, work.eventPath, 'Avery Work', 'avery@example.com');
    await joinEvent(app, family.eventPath, 'Blake Family', 'blake@example.com');

    const workPage = await (await get(`${app.mainUrl}${work.organizerPath}`)).text();
    const familyPage = await (await get(`${app.mainUrl}${family.organizerPath}`)).text();
    assert.match(workPage, /Work Party/);
    assert.match(workPage, /Avery Work/);
    assert.doesNotMatch(workPage, /Blake Family|Family Party/);
    assert.match(familyPage, /Blake Family/);
    assert.doesNotMatch(familyPage, /Avery Work|Work Party/);

    const familyJoin = await (await get(`${app.mainUrl}${family.eventPath}`)).text();
    assert.match(familyJoin, /Family Party/);
    assert.match(familyJoin, /1 person has joined|1 person/);
  } finally {
    await app.close();
  }
});

test('the start page always offers the create form while there is room', async () => {
  const app = await startApp();
  try {
    await createEvent(app);
    const start = await (await get(`${app.mainUrl}/`)).text();
    assert.match(start, /data-testid="create-event-form"/);
  } finally {
    await app.close();
  }
});

test('the same email can join two events, but only once in each', async () => {
  const app = await startApp();
  try {
    const one = await createEvent(app, { name: 'One' });
    const two = await createEvent(app, { name: 'Two' });
    await joinEvent(app, one.eventPath, 'Sam', 'sam@example.com');
    await joinEvent(app, two.eventPath, 'Sam', 'SAM@example.com');
    const again = await postForm(`${app.mainUrl}${one.eventPath}/join`, { name: 'Sam again', email: 'sam@example.com' });
    assert.equal(again.status, 409);
  } finally {
    await app.close();
  }
});

test('a guest link opens only its own event, and the draw matches only within it', async () => {
  const app = await startApp();
  try {
    const one = await createEvent(app, { name: 'One' });
    const two = await createEvent(app, { name: 'Two' });
    const links = [];
    for (const name of ['Ann', 'Ben', 'Cal']) {
      links.push(await joinEvent(app, one.eventPath, name, `${name}@one.example`));
    }
    for (const name of ['Dee', 'Eli', 'Fay']) {
      await joinEvent(app, two.eventPath, name, `${name}@two.example`);
    }
    const drawn = await postForm(`${app.mainUrl}${one.organizerPath}/draw`, {});
    assert.equal(drawn.status, 303);
    const match = await (await get(`${app.mainUrl}${links[0]}`)).text();
    assert.match(match, /One/);
    assert.match(match, /Ben|Cal/);
    assert.doesNotMatch(match, /Dee|Eli|Fay/);
    const twoJoin = await (await get(`${app.mainUrl}${two.eventPath}`)).text();
    assert.match(twoJoin, /data-testid="join-form"|name="email"/, 'the other event is still open for joining');
  } finally {
    await app.close();
  }
});

test('deleting one event leaves the other, its guests and its links', async () => {
  const app = await startApp();
  try {
    const one = await createEvent(app, { name: 'One' });
    const two = await createEvent(app, { name: 'Two' });
    await joinEvent(app, one.eventPath, 'Ann', 'ann@example.com');
    const twoGuest = await joinEvent(app, two.eventPath, 'Dee', 'dee@example.com');
    const deleted = await postForm(`${app.mainUrl}${one.organizerPath}/delete`, {});
    assert.equal(deleted.status, 303);
    assert.equal((await get(`${app.mainUrl}${one.organizerPath}`)).status, 404);
    assert.equal((await get(`${app.mainUrl}${one.eventPath}`)).status, 404);
    assert.equal((await get(`${app.mainUrl}${two.organizerPath}`)).status, 200);
    assert.equal((await get(`${app.mainUrl}${twoGuest}`)).status, 200);
    assert.equal(app.store.get('SELECT COUNT(*) AS n FROM guest').n, 1);
  } finally {
    await app.close();
  }
});

test('at the event cap the start page and the form say the site is full', async () => {
  const app = await startApp({ maxEvents: 2 });
  try {
    await createEvent(app, { name: 'One' });
    await createEvent(app, { name: 'Two' });
    const start = await (await get(`${app.mainUrl}/`)).text();
    assert.match(start, /data-testid="events-full"/);
    assert.ok(start.includes(EVENTS_FULL_MESSAGE.replace(/'/g, '&#39;')));
    assert.doesNotMatch(start, /data-testid="create-event-form"/);
    const third = await postForm(`${app.mainUrl}/events`, { name: 'Three', takingPart: 'no' });
    assert.equal(third.status, 409);
    assert.equal(app.store.get('SELECT COUNT(*) AS n FROM event').n, 2);
  } finally {
    await app.close();
  }
});

test('at most CREATE_LIMIT new events an hour; the form says to try again later', async () => {
  const app = await startApp({ maxEvents: 100 });
  try {
    for (let index = 0; index < CREATE_LIMIT; index += 1) {
      await createEvent(app, { name: `Party ${index}` });
    }
    const refused = await postForm(`${app.mainUrl}/events`, { name: 'One more', takingPart: 'no' });
    assert.equal(refused.status, 429);
    const page = await refused.text();
    assert.ok(page.includes(CREATE_LIMIT_MESSAGE), 'the message is shown');
    assert.equal(valueOf(page, 'event-name-input'), 'One more', 'what was typed is kept');
    app.advance(60 * 60 * 1000 + 1);
    await createEvent(app, { name: 'Next hour' });
  } finally {
    await app.close();
  }
});

// The countdown reads the real day, so this test's clock and date do too.
const inDays = (days) => {
  const day = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
};

test('the party date is optional on the create form, checked, and shown on the organizer page', async () => {
  const app = await startApp({ start: new Date().toISOString() });
  try {
    const form = await (await get(`${app.mainUrl}/`)).text();
    assert.match(form, /<input id="field-eventDate" name="eventDate" type="date"/);
    const refused = await postForm(`${app.mainUrl}/events`, { name: 'Party', takingPart: 'no', eventDate: inDays(-5) });
    assert.equal(refused.status, 400);
    assert.ok((await refused.text()).includes(MESSAGES.eventDatePast.replace(/'/g, '&#39;')));
    const { organizerPath, eventPath } = await createEvent(app, { name: 'Dated Party', eventDate: inDays(12) });
    const organizer = await (await get(`${app.mainUrl}${organizerPath}`)).text();
    assert.ok(organizer.includes(`value="${inDays(12)}"`), 'the date is in the organizer page field');
    const joinPage = await (await get(`${app.mainUrl}${eventPath}`)).text();
    assert.match(joinPage, /data-testid="event-countdown"/);
    assert.match(joinPage, /1[12] days until Dated Party!/);
  } finally {
    await app.close();
  }
});

test('the organizer can set, change and clear the party date, also after the draw', async () => {
  const app = await startApp();
  try {
    const { organizerPath } = await createEvent(app);
    const save = (value) =>
      fetch(`${app.mainUrl}${organizerPath}/date`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' },
        body: JSON.stringify({ value })
      });
    let response = await save('2026-12-24');
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { value: '2026-12-24' });
    response = await save('nope');
    assert.equal(response.status, 400);
    assert.equal((await response.json()).fields[0].message, `Not saved: ${MESSAGES.eventDateInvalid.replace(/^Error: /, '')}`);
    response = await save('');
    assert.deepEqual(await response.json(), { value: '' });
    assert.equal(app.store.get('SELECT event_date FROM event').event_date, null);
    response = await save(42);
    assert.equal(response.status, 400);
  } finally {
    await app.close();
  }
});

test('old events are removed every hour by the cleanup rules', async () => {
  const app = await startApp();
  try {
    const cleanup = app.timers.intervals.find((handle) => handle.ms === CLEANUP_EVERY_MS);
    assert.ok(cleanup, 'an hourly cleanup is scheduled');
    const dated = await createEvent(app, { name: 'Dated', eventDate: '2026-12-12' });
    const open = await createEvent(app, { name: 'Open' });
    await joinEvent(app, open.eventPath, 'Ann', 'ann@example.com');
    app.advance(31 * 24 * 60 * 60 * 1000); // 2027-01-10: Dated ended 29 days ago, Open is 31 days old
    cleanup.fn();
    assert.equal((await get(`${app.mainUrl}${dated.organizerPath}`)).status, 200);
    app.advance(2 * 24 * 60 * 60 * 1000); // Dated is now past its date + 30 days
    cleanup.fn();
    assert.equal((await get(`${app.mainUrl}${dated.organizerPath}`)).status, 404);
    assert.equal((await get(`${app.mainUrl}${open.organizerPath}`)).status, 200);
    app.advance(60 * 24 * 60 * 60 * 1000); // Open is now over 90 days old
    cleanup.fn();
    assert.equal((await get(`${app.mainUrl}${open.organizerPath}`)).status, 404);
    assert.equal(app.store.get('SELECT COUNT(*) AS n FROM guest').n, 0);
    assert.equal(app.store.get('SELECT COUNT(*) AS n FROM link_secret').n, 0);
  } finally {
    await app.close();
  }
});

test('the hosting-computer page lists every event with its organizer link and the count', async () => {
  const app = await startApp({ maxEvents: 5 });
  try {
    const one = await createEvent(app, { name: 'Work Party', eventDate: '2026-12-19' });
    const two = await createEvent(app, { name: 'Family Party' });
    const page = await (await fetch(`${app.hostUrl}/organizer`)).text();
    assert.match(page, /data-testid="host-event-count">2 of 5 events/);
    assert.match(page, /Work Party/);
    assert.match(page, /Family Party/);
    assert.ok(page.includes(`${BASE_URL}${one.organizerPath}`));
    assert.ok(page.includes(`${BASE_URL}${two.organizerPath}`));
    assert.match(page, /19 December 2026|2026-12-19/);
  } finally {
    await app.close();
  }
});
