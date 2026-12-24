// Store: secure_delete and compact() (NFR8.1, reliability-design.md "Delete
// event sequence").
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { readFileSync, statSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openStore, runCompaction } from '../../src/store.js';

let dir;
before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'santa-compact-'));
});
after(async () => {
  await rm(dir, { recursive: true, force: true });
});

let fileCount = 0;
function freshPath() {
  fileCount += 1;
  return join(dir, `store-${fileCount}.db`);
}

const ERASE_ME = 'zz-erase-me-7f3a';

function seed(store) {
  store.run(
    'INSERT INTO event (event_id, name, gift_expectations, organizer_takes_part, status, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    'ev1', `Party ${ERASE_ME}`, `Bring ${ERASE_ME}`, 0, 'open', '2026-12-18T10:00:00.000Z'
  );
  store.run(
    'INSERT INTO question (question_id, event_id, text, required, position) VALUES (?, ?, ?, ?, ?)',
    'q1', 'ev1', `Hobbies ${ERASE_ME}?`, 1, 1
  );
  store.run(
    'INSERT INTO guest (guest_id, event_id, name, email, email_key, is_organizer, joined_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    'g1', 'ev1', `Ana ${ERASE_ME}`, `${ERASE_ME}@example.com`, `${ERASE_ME}@example.com`, 0, '2026-12-18T10:00:00.000Z'
  );
  store.run('INSERT INTO answer (answer_id, guest_id, question_id, text) VALUES (?, ?, ?, ?)', 'a1', 'g1', 'q1', `Chess ${ERASE_ME}`);
}

function rawBytesContain(path, text) {
  const needle = Buffer.from(text, 'utf8');
  return ['', '-wal', '-shm'].some((ending) => {
    const file = `${path}${ending}`;
    return existsSync(file) && readFileSync(file).includes(needle);
  });
}

test('the store opens with secure_delete on (reliability-design.md)', () => {
  const store = openStore(freshPath());
  try {
    assert.equal(store.get('PRAGMA secure_delete').secure_delete, 1);
  } finally {
    store.close();
  }
});

test('compact() runs VACUUM and a truncating checkpoint, leaving the -wal file empty (NFR8.1)', () => {
  const path = freshPath();
  const store = openStore(path);
  try {
    seed(store);
    assert.ok(statSync(`${path}-wal`).size > 0, 'the write-ahead log holds the seeded rows');
    assert.deepEqual(store.compact(), { ok: true });
    assert.equal(statSync(`${path}-wal`).size, 0);
    assert.equal(store.get('SELECT COUNT(*) AS n FROM guest').n, 1, 'compaction keeps live rows');
  } finally {
    store.close();
  }
});

test('deleted rows leave no trace in the database, -wal or -shm bytes after compact() (NFR8.1)', () => {
  const path = freshPath();
  const store = openStore(path);
  try {
    seed(store);
    store.inTransaction(() => {
      store.run('DELETE FROM answer');
      store.run('DELETE FROM guest');
      store.run('DELETE FROM question');
      store.run('DELETE FROM event');
    });
    assert.deepEqual(store.compact(), { ok: true });
    assert.equal(rawBytesContain(path, ERASE_ME), false);
  } finally {
    store.close();
  }
});

test('compact() inside a transaction is reported as a vacuum failure, not thrown', () => {
  const store = openStore(freshPath());
  try {
    store.inTransaction(() => {
      const result = store.compact();
      assert.equal(result.ok, false);
      assert.equal(result.step, 'vacuum');
      assert.ok(result.error);
    });
  } finally {
    store.close();
  }
});

test('a busy checkpoint is a failure (reliability-design.md "Failure detection")', () => {
  const result = runCompaction({
    vacuum: () => {},
    checkpoint: () => ({ busy: 1, log: 4, checkpointed: 4 })
  });
  assert.equal(result.ok, false);
  assert.equal(result.step, 'checkpoint');
  assert.equal(result.error.code, 'SQLITE_BUSY');
});

test('a checkpoint that copied fewer frames than the log holds is a failure', () => {
  const result = runCompaction({
    vacuum: () => {},
    checkpoint: () => ({ busy: 0, log: 7, checkpointed: 3 })
  });
  assert.equal(result.ok, false);
  assert.equal(result.step, 'checkpoint');
  assert.equal(result.error.code, 'CHECKPOINT_INCOMPLETE');
});

test('VACUUM throwing is reported the same way and the checkpoint is not tried', () => {
  let checkpointCalls = 0;
  const failure = Object.assign(new Error('database is locked'), { code: 'ERR_SQLITE_ERROR' });
  const result = runCompaction({
    vacuum: () => {
      throw failure;
    },
    checkpoint: () => {
      checkpointCalls += 1;
      return { busy: 0, log: 0, checkpointed: 0 };
    }
  });
  assert.deepEqual(result, { ok: false, step: 'vacuum', error: failure });
  assert.equal(checkpointCalls, 0);
});

test('a checkpoint that throws is reported as a checkpoint failure', () => {
  const failure = new Error('disk I/O error');
  const result = runCompaction({ vacuum: () => {}, checkpoint: () => { throw failure; } });
  assert.deepEqual(result, { ok: false, step: 'checkpoint', error: failure });
});
