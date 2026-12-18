// Backup command (NFR7.6, reliability-design.md): a consistent copy that
// holds every committed change, also while the app has the file open.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm, readdir, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { openStore } from '../../src/store.js';
import { runBackup, backupFileName } from '../../src/backup.js';

const BACKUP = resolve('src/backup.js');

let dir;
let store;
let dbPath;
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'santa-backup-'));
  dbPath = join(dir, 'santa.db');
  store = openStore(dbPath); // the "running app" keeps its connection open
  store.inTransaction(() => {
    store.run(
      "INSERT INTO event (event_id, name, gift_expectations, organizer_takes_part, status, created_at) VALUES ('ev1', 'Party', '', 0, 'open', 'x')"
    );
    for (let index = 0; index < 5; index += 1) {
      store.run(
        "INSERT INTO guest (guest_id, event_id, name, email, email_key, is_organizer, joined_at) VALUES (?, 'ev1', ?, ?, ?, 0, 'x')",
        `g${index}`, `Guest ${index}`, `g${index}@example.com`, `g${index}@example.com`
      );
    }
  });
});
afterEach(async () => {
  store.close();
  await rm(dir, { recursive: true, force: true });
});

function runCommand(env) {
  const clean = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('SANTA_')));
  return new Promise((done) => {
    const child = spawn(process.execPath, [BACKUP], { cwd: dir, env: { ...clean, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    child.on('exit', (code) => done({ code, stdout, stderr }));
  });
}

function countIn(path, table) {
  const copy = new DatabaseSync(path, { readOnly: true });
  try {
    assert.equal(copy.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
    return copy.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n;
  } finally {
    copy.close();
  }
}

test('backupFileName is santa-YYYYMMDD-HHMMSS.db in local time', () => {
  assert.equal(backupFileName(new Date(2026, 11, 24, 9, 5, 7)), 'santa-20261224-090507.db');
});

test('node src/backup.js writes a checked copy with every committed change while the app runs (NFR7.6)', async () => {
  // The committed rows are still in the write-ahead log, not the main file.
  assert.ok((await stat(`${dbPath}-wal`)).size > 0);
  const backupDir = join(dir, 'backups');
  const result = await runCommand({ SANTA_DB_PATH: dbPath, SANTA_BACKUP_DIR: backupDir });
  assert.equal(result.code, 0, result.stderr);
  const files = await readdir(backupDir);
  assert.equal(files.length, 1);
  assert.match(files[0], /^santa-\d{8}-\d{6}\.db$/);
  assert.ok(result.stdout.includes(files[0]));
  assert.equal(countIn(join(backupDir, files[0]), 'guest'), 5);
  assert.equal(countIn(join(backupDir, files[0]), 'event'), 1);
});

test('falls back to VACUUM INTO when the backup function is missing (NFR7.6)', async () => {
  const backupDir = join(dir, 'vacuum');
  const file = await runBackup({ dbPath, backupDir, now: () => new Date(2026, 11, 24, 9, 5, 7), backup: undefined });
  assert.equal(file, join(backupDir, 'santa-20261224-090507.db'));
  assert.equal(countIn(file, 'guest'), 5);
});

test('a copy that fails the integrity check is deleted and the command fails', async () => {
  const backupDir = join(dir, 'broken');
  await assert.rejects(
    runBackup({ dbPath, backupDir, now: () => new Date(2026, 11, 24, 9, 5, 7), backup: async (_db, path) => writeFile(path, 'not a database') }),
    /check/
  );
  assert.deepEqual(await readdir(backupDir), []);
});

test('a missing database file exits 1 with a plain message and creates nothing', async () => {
  const result = await runCommand({ SANTA_DB_PATH: join(dir, 'missing.db'), SANTA_BACKUP_DIR: join(dir, 'b') });
  assert.equal(result.code, 1);
  assert.match(result.stderr, /no data file/);
  assert.ok(!result.stderr.includes('    at '));
  await assert.rejects(stat(join(dir, 'missing.db')));
});
