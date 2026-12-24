// Store: schema, pragmas and inTransaction (entities.md, NFR7.1, NFR7.2,
// NFR10.2, NFR10.3, NFR10.4).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { openStore } from '../../src/store.js';

let dir;
before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'santa-store-'));
});
after(async () => {
  await rm(dir, { recursive: true, force: true });
});

let fileCount = 0;
function freshPath() {
  fileCount += 1;
  return join(dir, `store-${fileCount}.db`);
}

function columnsOf(store, table) {
  return store.all(`PRAGMA table_info("${table}")`).map((column) => column.name);
}

test('creates the six tables with the named columns on an empty file', () => {
  const store = openStore(freshPath());
  try {
    const tables = store
      .all("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .map((row) => row.name);
    assert.deepEqual(tables, ['answer', 'event', 'guest', 'link_secret', 'match', 'question']);
    assert.deepEqual(columnsOf(store, 'event'), [
      'event_id', 'name', 'gift_expectations', 'organizer_takes_part', 'status', 'created_at', 'event_date' // owner request 2026-12-24
    ]);
    assert.deepEqual(columnsOf(store, 'question'), [
      'question_id', 'event_id', 'text', 'required', 'position'
    ]);
    assert.deepEqual(columnsOf(store, 'guest'), [
      'guest_id', 'event_id', 'name', 'email', 'email_key', 'is_organizer', 'joined_at'
    ]);
    assert.deepEqual(columnsOf(store, 'answer'), ['answer_id', 'guest_id', 'question_id', 'text']);
    assert.deepEqual(columnsOf(store, 'match'), ['giver_guest_id', 'recipient_guest_id', 'drawn_at']);
    assert.deepEqual(columnsOf(store, 'link_secret'), ['secret', 'kind', 'subject_id', 'created_at', 'event_id']); // owner request 2026-12-24
  } finally {
    store.close();
  }
});

test('opens with WAL, full sync, foreign keys on and a 5,000 ms busy timeout', () => {
  const store = openStore(freshPath());
  try {
    assert.equal(store.get('PRAGMA journal_mode').journal_mode, 'wal');
    assert.equal(store.get('PRAGMA synchronous').synchronous, 2);
    assert.equal(store.get('PRAGMA foreign_keys').foreign_keys, 1);
    assert.equal(store.get('PRAGMA busy_timeout').timeout, 5000);
  } finally {
    store.close();
  }
});

function insertEvent(store, status = 'open') {
  store.run(
    'INSERT INTO event (event_id, name, gift_expectations, organizer_takes_part, status, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    'ev1', 'Party', '', 0, status, '2026-12-18T10:00:00.000Z'
  );
}

function insertGuest(store, guestId, emailKey) {
  store.run(
    'INSERT INTO guest (guest_id, event_id, name, email, email_key, is_organizer, joined_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    guestId, 'ev1', `Guest ${guestId}`, emailKey, emailKey, 0, '2026-12-18T10:00:00.000Z'
  );
}

test('the schema refuses values its constraints forbid', () => {
  const store = openStore(freshPath());
  try {
    assert.throws(() => insertEvent(store, 'finished'), /CHECK constraint failed/);
    insertEvent(store);
    insertGuest(store, 'g1', 'a@example.com');
    insertGuest(store, 'g2', 'b@example.com');
    assert.throws(() => insertGuest(store, 'g3', 'a@example.com'), /UNIQUE constraint failed/);
    assert.throws(
      () => store.run('INSERT INTO "match" (giver_guest_id, recipient_guest_id, drawn_at) VALUES (?, ?, ?)', 'g1', 'g1', 'x'),
      /CHECK constraint failed/
    );
    assert.throws(
      () => store.run('INSERT INTO "match" (giver_guest_id, recipient_guest_id, drawn_at) VALUES (?, ?, ?)', 'g1', 'nobody', 'x'),
      /FOREIGN KEY constraint failed/
    );
    store.run('INSERT INTO question (question_id, event_id, text, required, position) VALUES (?, ?, ?, ?, ?)', 'q1', 'ev1', 'Hobbies?', 1, 1);
    assert.throws(
      () => store.run('INSERT INTO question (question_id, event_id, text, required, position) VALUES (?, ?, ?, ?, ?)', 'q2', 'ev1', 'Again?', 0, 1),
      /UNIQUE constraint failed/
    );
    store.run('INSERT INTO answer (answer_id, guest_id, question_id, text) VALUES (?, ?, ?, ?)', 'a1', 'g1', 'q1', 'Chess');
    assert.throws(
      () => store.run('INSERT INTO answer (answer_id, guest_id, question_id, text) VALUES (?, ?, ?, ?)', 'a2', 'g1', 'q1', 'Again'),
      /UNIQUE constraint failed/
    );
    assert.throws(
      () => store.run('INSERT INTO link_secret (secret, kind, subject_id, created_at) VALUES (?, ?, ?, ?)', 's1', 'admin', null, 'x'),
      /CHECK constraint failed/
    );
  } finally {
    store.close();
  }
});

test('inTransaction commits what fn wrote and returns its result', () => {
  const path = freshPath();
  const store = openStore(path);
  const result = store.inTransaction(() => {
    insertEvent(store);
    return 'done';
  });
  assert.equal(result, 'done');
  store.close();
  // NFR7.1: the change is on disk after a restart.
  const reopened = openStore(path);
  try {
    assert.equal(reopened.get('SELECT name FROM event').name, 'Party');
  } finally {
    reopened.close();
  }
});

test('inTransaction rolls back everything when fn throws, and passes the error on', () => {
  const store = openStore(freshPath());
  try {
    assert.throws(
      () => store.inTransaction(() => {
        insertEvent(store);
        throw new Error('boom');
      }),
      /boom/
    );
    assert.equal(store.get('SELECT COUNT(*) AS n FROM event').n, 0);
    // The store is usable again afterwards.
    store.inTransaction(() => insertEvent(store));
    assert.equal(store.get('SELECT COUNT(*) AS n FROM event').n, 1);
  } finally {
    store.close();
  }
});

test('inTransaction rejects a promise-returning fn: rolls back and throws', () => {
  const store = openStore(freshPath());
  try {
    assert.throws(
      () => store.inTransaction(async () => {
        insertEvent(store);
      }),
      /must be synchronous/
    );
    assert.equal(store.get('SELECT COUNT(*) AS n FROM event').n, 0);
  } finally {
    store.close();
  }
});

test('inTransaction refuses to nest', () => {
  const store = openStore(freshPath());
  try {
    assert.throws(() => store.inTransaction(() => store.inTransaction(() => 1)), /nested/);
    assert.equal(store.get('SELECT COUNT(*) AS n FROM event').n, 0);
  } finally {
    store.close();
  }
});

// A second process holds the immediate write lock for `holdMs`.
function holdLock(path, holdMs) {
  const code = `
    const { DatabaseSync } = require('node:sqlite');
    const db = new DatabaseSync(process.argv[1]);
    db.exec('BEGIN IMMEDIATE');
    process.stdout.write('locked\\n');
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, Number(process.argv[2]));
    db.exec('COMMIT');
    db.close();
  `;
  const child = spawn(process.execPath, ['-e', code, path, String(holdMs)], { stdio: ['ignore', 'pipe', 'inherit'] });
  const ready = new Promise((resolve, reject) => {
    child.stdout.on('data', (chunk) => {
      if (String(chunk).includes('locked')) {
        resolve();
      }
    });
    child.on('error', reject);
  });
  const exited = new Promise((resolve) => child.on('exit', resolve));
  return { ready, exited };
}

test('a writer waits for a second connection that holds the lock, then commits (NFR10.1)', async () => {
  const path = freshPath();
  const store = openStore(path);
  try {
    const holder = holdLock(path, 800);
    await holder.ready;
    const started = Date.now();
    store.inTransaction(() => insertEvent(store));
    const waited = Date.now() - started;
    assert.ok(waited >= 500, `waited only ${waited} ms`);
    assert.equal(store.get('SELECT COUNT(*) AS n FROM event').n, 1);
    await holder.exited;
  } finally {
    store.close();
  }
});

test('a writer gives up after about 5 seconds and changes nothing (NFR10.2)', async () => {
  const path = freshPath();
  const store = openStore(path);
  try {
    const holder = holdLock(path, 7000);
    await holder.ready;
    const started = Date.now();
    assert.throws(() => store.inTransaction(() => insertEvent(store)), /locked|busy/i);
    const waited = Date.now() - started;
    assert.ok(waited >= 4500 && waited < 6900, `waited ${waited} ms`);
    await holder.exited;
    assert.equal(store.get('SELECT COUNT(*) AS n FROM event').n, 0);
  } finally {
    store.close();
  }
});
