// W6 Delete the event (US6.3, AC6.3.1-AC6.3.3, BR5.1, NFR7.2-NFR7.5,
// NFR8.1, NFR8.2, NFR10.2, NFR11.2, NFR11.4).
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync, writeFileSync, readdirSync, chmodSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  startTestApp,
  createEventVia,
  currentEventId,
  joinVia,
  postForm,
  saveJson,
  seedQuestions,
  movableClock
} from './helpers.js';

const ERASE = 'zz-erase-me-7f3a';
const DAY_MS = 24 * 60 * 60 * 1000;

let app;
let held = [];
afterEach(async () => {
  for (const release of held) {
    release();
  }
  held = [];
  await app.close();
});

const decode = (page) => page.replaceAll('&#39;', "'");

// An event with three guests who answered, a finished draw, and every
// secret. (U4 BR1.1: the draw needs at least 3, so a third guest was added.)
async function seededEvent({ draw = true } = {}) {
  const organizerPath = await createEventVia(app, { name: `Party ${ERASE}`, giftExpectations: `Bring ${ERASE}-gift` });
  const eventId = currentEventId(app.store);
  const [questionId] = seedQuestions(app.store, [{ text: `Hobbies ${ERASE}?`, required: true }]);
  const personal = [];
  for (const key of ['ana', 'ben', 'cy']) {
    const welcome = await joinVia(app, eventId, {
      name: `${key}-${ERASE}`,
      email: `${key}-${ERASE}@example.com`,
      [`answer-${questionId}`]: `answer-${key}-${ERASE}`
    });
    personal.push(welcome.replace(/\/welcome$/, ''));
  }
  if (draw) {
    await postForm(`${app.mainUrl}${organizerPath}/draw`, {});
  }
  return { organizerPath, eventId, personal };
}

function writeCopies(names) {
  for (const name of names) {
    const database = new DatabaseSync(join(app.settings.backupDir, name));
    database.exec(`CREATE TABLE copy (x TEXT); INSERT INTO copy VALUES ('${ERASE}')`);
    database.close();
  }
}

// Keeps a backup copy impossible to remove: an open SQLite handle on Windows,
// a read-only folder elsewhere.
function holdCopy(name) {
  if (process.platform === 'win32') {
    const handle = new DatabaseSync(join(app.settings.backupDir, name));
    handle.prepare('SELECT COUNT(*) AS n FROM copy').get();
    held.push(() => handle.close());
  } else {
    chmodSync(app.settings.backupDir, 0o555);
    held.push(() => chmodSync(app.settings.backupDir, 0o755));
  }
}

function storeFilesContain(text) {
  const needle = Buffer.from(text, 'utf8');
  return ['', '-wal', '-shm'].filter((ending) => {
    const file = `${app.settings.dbPath}${ending}`;
    return existsSync(file) && readFileSync(file).includes(needle);
  });
}

const deleteEvent = (organizerPath, headers = {}) =>
  fetch(`${app.mainUrl}${organizerPath}/delete`, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'content-type': 'application/x-www-form-urlencoded', 'sec-fetch-site': 'same-origin', origin: 'null', ...headers },
    body: ''
  });

test('the confirmation page works without scripts: wording, Cancel back to S2 and the form (AC6.3.2, W6 step 1)', async () => {
  app = await startTestApp();
  const { organizerPath } = await seededEvent({ draw: false });
  const response = await fetch(`${app.mainUrl}${organizerPath}/delete`);
  assert.equal(response.status, 200);
  const page = decode(await response.text());
  assert.match(page, /<h1[^>]*>Delete this event\?<\/h1>/);
  assert.ok(page.includes("This removes 3 guests, their answers, the questions, the draw and every link. It can't be undone."));
  assert.match(page, new RegExp(`<a[^>]*href="${organizerPath}"[^>]*data-testid="delete-event-cancel"`));
  assert.match(page, new RegExp(`<form[^>]*method="post"[^>]*action="${organizerPath}/delete"`));
  const organizer = await (await fetch(`${app.mainUrl}${organizerPath}`)).text();
  assert.match(organizer, new RegExp(`<a[^>]*href="${organizerPath}/delete"[^>]*data-testid="delete-event-button"`));
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM event').n, 1, 'opening the page deletes nothing');
});

test('delete removes every record and backup copy, then S1 is offered and every old link is byte-identical S7a (AC6.3.1, AC6.3.3, NFR8.2)', async () => {
  app = await startTestApp();
  const { organizerPath, eventId, personal } = await seededEvent();
  writeCopies(['santa-20261220-101010.db', 'santa-20261221-101010.db']);
  writeFileSync(join(app.settings.backupDir, 'notes.txt'), 'keep me');
  const response = await deleteEvent(organizerPath);
  assert.equal(response.status, 303);
  assert.equal(response.headers.get('location'), '/');
  for (const table of ['"match"', 'answer', 'guest', 'link_secret', 'question', 'event']) {
    assert.equal(app.store.get(`SELECT COUNT(*) AS n FROM ${table}`).n, 0, table);
  }
  assert.deepEqual(readdirSync(app.settings.backupDir), ['notes.txt']);
  const start = await (await fetch(`${app.mainUrl}/`)).text();
  assert.match(start, /<h1[^>]*>Create your Secret Santa event<\/h1>/);
  const reference = await (await fetch(`${app.mainUrl}/nothing-here`)).text();
  for (const path of [organizerPath, `${organizerPath}/delete`, `/e/${eventId}`, ...personal, `${personal[0]}/welcome`]) {
    const old = await fetch(`${app.mainUrl}${path}`);
    assert.equal(old.status, 404, path);
    assert.equal(await old.text(), reference, path);
  }
  assert.equal((await postForm(`${app.mainUrl}/events`, { name: 'Next year', takingPart: 'no' })).status, 303, 'a new event at once');
});

test('afterwards no seeded string is in the database, -wal or -shm bytes (NFR8.1)', async () => {
  app = await startTestApp();
  const { organizerPath } = await seededEvent();
  await saveJson(`${app.mainUrl}${organizerPath}/expectations`, 'PATCH', { value: `Changed ${ERASE}-later` });
  const secrets = app.store.all('SELECT secret FROM link_secret').map((row) => row.secret);
  assert.equal((await deleteEvent(organizerPath)).status, 303);
  assert.deepEqual(storeFilesContain(ERASE), []);
  for (const secret of secrets) {
    assert.deepEqual(storeFilesContain(secret), [], 'no secret left');
  }
  assert.equal(statSync(`${app.settings.dbPath}-wal`).size, 0);
});

test('a copy that cannot be removed: the event is deleted, the name is logged and listed at /deleted/{token} (Q3, NFR7.4, NFR11.2)', async () => {
  const clock = movableClock();
  app = await startTestApp({ now: clock.now });
  const { organizerPath } = await seededEvent();
  const copies = ['santa-20261220-101010.db', 'santa-20261221-101010.db'];
  writeCopies(copies);
  holdCopy(copies[1]);
  const response = await deleteEvent(organizerPath);
  assert.equal(response.status, 303);
  const location = response.headers.get('location');
  assert.match(location, /^\/deleted\/[A-Za-z0-9_-]{22}$/);
  assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM event').n, 0, 'the delete stays done');

  const leftover = await fetch(`${app.mainUrl}${location}`);
  assert.equal(leftover.status, 200);
  assert.equal(leftover.headers.get('cache-control'), 'no-store');
  assert.equal(leftover.headers.get('referrer-policy'), 'no-referrer');
  const page = decode(await leftover.text());
  assert.match(page, /<h1[^>]*>The event was deleted\.<\/h1>/);
  assert.ok(page.includes("These backup files couldn't be removed. Delete them by hand:"));
  const listed = [...page.matchAll(/<li class="leftover-file">([^<]*)<\/li>/g)].map((match) => match[1]);
  if (process.platform === 'win32') {
    assert.deepEqual(listed, [copies[1]]);
  } else {
    assert.deepEqual(listed.sort(), copies);
  }
  assert.ok(!page.includes(ERASE), 'names only, never contents');
  assert.ok((await fetch(`${app.mainUrl}${location}`)).status === 200, 'reloading shows it again');

  const log = await app.readLog();
  assert.match(log, new RegExp(`backup-not-removed file=${copies[1].replace('.', '\\.')} error=E[A-Z]+`));
  assert.ok(!log.includes(ERASE), 'no personal data in the log (NFR11.4)');
  assert.ok(!log.includes(location.split('/')[2]), 'the token is not logged');

  const token = location.split('/')[2];
  const changed = `${token.slice(0, -1)}${token.endsWith('A') ? 'B' : 'A'}`;
  const reference = await (await fetch(`${app.mainUrl}/nothing-here`)).text();
  const wrong = await fetch(`${app.mainUrl}/deleted/${changed}`);
  assert.equal(wrong.status, 404);
  assert.equal(await wrong.text(), reference);
  clock.advance(DAY_MS + 1000);
  const expired = await fetch(`${app.mainUrl}${location}`);
  assert.equal(expired.status, 404, 'gone after 24 hours');
  assert.equal(await expired.text(), reference);
});

test('creating a new event clears the leftover page', async () => {
  app = await startTestApp();
  const { organizerPath } = await seededEvent({ draw: false });
  writeCopies(['santa-20261220-101010.db']);
  holdCopy('santa-20261220-101010.db');
  const location = (await deleteEvent(organizerPath)).headers.get('location');
  assert.equal((await fetch(`${app.mainUrl}${location}`)).status, 200);
  await createEventVia(app);
  assert.equal((await fetch(`${app.mainUrl}${location}`)).status, 404);
});

test('a missing backup folder is nothing to remove (NFR7.5)', async () => {
  app = await startTestApp({ backupDir: join(process.cwd(), 'test', 'u2', 'no-such-backups-folder') });
  const { organizerPath } = await seededEvent({ draw: false });
  const response = await deleteEvent(organizerPath);
  assert.equal(response.status, 303);
  assert.equal(response.headers.get('location'), '/');
  assert.equal(await app.readLog(), '');
});

test('a compaction failure leaves the event deleted, logs one line, and the next start compacts (NFR8.1)', async () => {
  const fault = { compact: false };
  app = await startTestApp({
    wrapStore: (store) => ({
      ...store,
      compact: () => (fault.compact ? { ok: false, step: 'vacuum', error: Object.assign(new Error('locked'), { code: 'SQLITE_BUSY' }) } : store.compact())
    })
  });
  const { organizerPath } = await seededEvent();
  fault.compact = true;
  const response = await deleteEvent(organizerPath);
  assert.equal(response.status, 303);
  assert.equal(response.headers.get('location'), '/');
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM event').n, 0);
  const lines = (await app.readLog()).trim().split('\n');
  assert.equal(lines.length, 1);
  assert.match(lines[0], /^\d{4}-\d{2}-\d{2}T\S+ delete-compact-failed step=vacuum error=SQLITE_BUSY$/);

  fault.compact = false;
  await app.restart();
  assert.equal(statSync(`${app.settings.dbPath}-wal`).size, 0);
  assert.deepEqual(storeFilesContain(ERASE), []);
  assert.equal((await fetch(`${app.mainUrl}/`)).status, 200, 'the restarted app answers');
});

test('a start-up compaction failure is logged and does not stop the start', async () => {
  const fault = { compact: false };
  app = await startTestApp({
    wrapStore: (store) => ({
      ...store,
      compact: () => (fault.compact ? { ok: false, step: 'checkpoint', error: Object.assign(new Error('busy'), { code: 'SQLITE_BUSY' }) } : store.compact())
    })
  });
  fault.compact = true;
  await app.restart();
  assert.equal((await fetch(`${app.mainUrl}/`)).status, 200);
  assert.match(await app.readLog(), /start-compact-failed step=checkpoint error=SQLITE_BUSY/);
});

test('two deletes at once remove the event once; the second gets S7a (NFR10.2)', async () => {
  app = await startTestApp();
  const { organizerPath } = await seededEvent();
  const responses = await Promise.all([deleteEvent(organizerPath), deleteEvent(organizerPath)]);
  assert.deepEqual(responses.map((response) => response.status).sort(), [303, 404]);
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM event').n, 0);
});

test('a store fault during the delete rolls everything back and shows the fault page (BR5.1, NFR7.2, NFR11.1)', async () => {
  const fault = { on: false };
  app = await startTestApp({
    wrapStore: (store) => ({
      ...store,
      run(sql, ...params) {
        if (fault.on && sql.startsWith('DELETE FROM link_secret')) {
          throw new Error(`injected fault ${ERASE}`);
        }
        return store.run(sql, ...params);
      }
    })
  });
  const { organizerPath } = await seededEvent();
  fault.on = true;
  const response = await deleteEvent(organizerPath);
  assert.equal(response.status, 500);
  assert.ok((await response.text()).includes('Something went wrong. Try again.'));
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM event').n, 1);
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM guest').n, 3);
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM "match"').n, 3);
  const log = await app.readLog();
  assert.ok(log.includes('\tPOST\t/o/***/delete\tfailed\tError\t'));
  assert.ok(!log.includes(ERASE));
});
