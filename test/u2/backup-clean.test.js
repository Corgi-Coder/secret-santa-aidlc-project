// Backup copy removal (BR5.1, NFR7.4, NFR7.5, NFR11.4).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile, readdir } from 'node:fs/promises';
import { rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { removeBackupCopies, BACKUP_NAME_PATTERN } from '../../src/backup-clean.js';
import { backupFileName } from '../../src/backup.js';

let dir;
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'santa-clean-'));
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

const COPIES = ['santa-20261220-101010.db', 'santa-20261221-080000.db', 'santa-20261222-235959.db'];

test('the pattern matches the backup command\'s own names and nothing looser (NFR7.4)', () => {
  assert.match(backupFileName(new Date(2026, 11, 20, 9, 5, 7)), BACKUP_NAME_PATTERN);
  for (const other of ['notes.txt', 'santa-2026122-101010.db', 'santa-20261220-101010.db.bak', 'my-santa-20261220-101010.db', 'santa-20261220-101010.db-wal', 'santa.db']) {
    assert.doesNotMatch(other, BACKUP_NAME_PATTERN, other);
  }
});

test('removes only the backup copies and leaves notes.txt (NFR7.4)', async () => {
  for (const name of [...COPIES, 'notes.txt', 'santa.db']) {
    await writeFile(join(dir, name), 'x');
  }
  const result = removeBackupCopies(dir);
  assert.deepEqual([...result.removed].sort(), COPIES);
  assert.deepEqual(result.leftover, []);
  assert.deepEqual((await readdir(dir)).sort(), ['notes.txt', 'santa.db']);
});

test('a missing or empty folder is nothing to remove (NFR7.5)', () => {
  assert.deepEqual(removeBackupCopies(join(dir, 'not-there')), { removed: [], leftover: [] });
  assert.deepEqual(removeBackupCopies(dir), { removed: [], leftover: [] });
});

test('a copy that cannot be removed is returned by name and the rest are still removed (NFR7.4, Q3)', async () => {
  for (const name of COPIES) {
    await writeFile(join(dir, name), 'x');
  }
  const busy = COPIES[1];
  const remove = (path) => {
    if (path.endsWith(busy)) {
      throw Object.assign(new Error('resource busy or locked'), { code: 'EBUSY' });
    }
    rmSync(path);
  };
  const result = removeBackupCopies(dir, { remove });
  assert.deepEqual(result.leftover, [{ file: busy, code: 'EBUSY' }]);
  assert.deepEqual([...result.removed].sort(), [COPIES[0], COPIES[2]]);
  assert.deepEqual(await readdir(dir), [busy]);
});

test('a folder that cannot be listed is reported as one leftover with its code, never thrown', () => {
  const list = () => {
    throw Object.assign(new Error('permission denied'), { code: 'EACCES' });
  };
  assert.deepEqual(removeBackupCopies(dir, { list }), { removed: [], leftover: [{ file: '(backup folder)', code: 'EACCES' }] });
});
