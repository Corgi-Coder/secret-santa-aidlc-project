// Backup copy removal after the event is deleted (BR5.1, NFR7.4, NFR7.5).
// Only files the backup command names are touched; anything else the owner
// keeps in SANTA_BACKUP_DIR stays. File contents are never read (NFR11.4).
import { readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { backupFileName } from './backup.js';

// Built from the backup command's own name format, so the two always agree:
// every digit of a sample name becomes \d (^santa-\d{8}-\d{6}\.db$).
const SAMPLE_NAME = backupFileName(new Date(2000, 0, 1, 0, 0, 0));
export const BACKUP_NAME_PATTERN = new RegExp(
  `^${SAMPLE_NAME.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\d/g, '\\d')}$`
);

const FOLDER = '(backup folder)';

// Each removal is tried on its own. Returns { removed: [file names],
// leftover: [{ file, code }] }; never throws, so a leftover never undoes the
// delete. A missing folder is nothing to remove (NFR7.5).
export function removeBackupCopies(backupDir, { list = readdirSync, remove = rmSync } = {}) {
  let names;
  try {
    names = list(backupDir);
  } catch (error) {
    if (error.code === 'ENOENT') {
      return { removed: [], leftover: [] };
    }
    return { removed: [], leftover: [{ file: FOLDER, code: error.code ?? error.constructor.name }] };
  }
  const removed = [];
  const leftover = [];
  for (const file of names.filter((name) => BACKUP_NAME_PATTERN.test(name))) {
    try {
      remove(join(backupDir, file));
      removed.push(file);
    } catch (error) {
      leftover.push({ file, code: error.code ?? error.constructor.name });
    }
  }
  return { removed, leftover };
}
