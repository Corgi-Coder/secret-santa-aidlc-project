// Backup command (NFR7.6, reliability-design.md): `node src/backup.js`
// writes <SANTA_BACKUP_DIR>/santa-YYYYMMDD-HHMMSS.db, a consistent copy that
// holds every committed change (including the write-ahead log), safe while
// the app runs. Prints the file name, or a plain message and exit code 1.
import { DatabaseSync, backup as sqliteBackup } from 'node:sqlite';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadStorageSettings } from './settings.js';

const pad = (value) => String(value).padStart(2, '0');

export function backupFileName(date) {
  const day = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
  const time = `${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
  return `santa-${day}-${time}.db`;
}

function escapeSqlString(text) {
  return text.replaceAll("'", "''");
}

// Opens the copy, makes it a single self-contained file and checks it;
// anything but "ok" deletes the copy and fails.
function checkCopy(path) {
  let ok = false;
  try {
    const copy = new DatabaseSync(path);
    try {
      copy.exec('PRAGMA journal_mode = DELETE');
      ok = copy.prepare('PRAGMA integrity_check').get().integrity_check === 'ok';
    } finally {
      copy.close();
    }
  } catch {
    ok = false;
  }
  if (!ok) {
    rmSync(path, { force: true });
    rmSync(`${path}-journal`, { force: true });
    throw new Error(`the copy ${path} failed its integrity check and was deleted`);
  }
}

// `backup` is node:sqlite's online backup; when it is missing, VACUUM INTO
// writes one consistent copy from a read transaction instead.
export async function runBackup({ dbPath, backupDir, now = () => new Date(), backup = sqliteBackup }) {
  if (!existsSync(dbPath)) {
    throw new Error(`there is no data file at ${dbPath}. Check SANTA_DB_PATH.`);
  }
  mkdirSync(backupDir, { recursive: true });
  const target = join(backupDir, backupFileName(now()));
  if (existsSync(target)) {
    throw new Error(`${target} already exists; wait a second and run the backup again.`);
  }
  const source = new DatabaseSync(dbPath);
  try {
    source.exec('PRAGMA busy_timeout = 5000');
    if (typeof backup === 'function') {
      await backup(source, target);
    } else {
      source.exec(`VACUUM INTO '${escapeSqlString(target)}'`);
    }
  } finally {
    source.close();
  }
  checkCopy(target);
  return target;
}

export async function main(env = process.env) {
  try {
    const { dbPath, backupDir } = loadStorageSettings(env);
    const file = await runBackup({ dbPath, backupDir });
    process.stdout.write(`Backup written: ${file}\n`);
  } catch (error) {
    process.stderr.write(`Backup failed: ${error.message}\n`);
    process.exitCode = 1;
  }
}

const invokedPath = process.argv[1] ? resolve(process.argv[1]) : '';
const thisPath = fileURLToPath(import.meta.url);
const sameFile = process.platform === 'win32' ? invokedPath.toLowerCase() === thisPath.toLowerCase() : invokedPath === thisPath;
if (sameFile) {
  main();
}
