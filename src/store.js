// Store: the one SQLite connection, the schema and inTransaction (contract C3,
// entities.md). Every changing request runs inside inTransaction (NFR10.1).
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const BUSY_TIMEOUT_MS = 5000; // NFR10.2

// Table and column names follow entities.md; nothing else is stored (NFR8.1).
const SCHEMA = `
CREATE TABLE IF NOT EXISTS event (
  event_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  gift_expectations TEXT NOT NULL DEFAULT '',
  organizer_takes_part INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'drawn')),
  created_at TEXT NOT NULL,
  event_date TEXT
);
CREATE TABLE IF NOT EXISTS question (
  question_id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL REFERENCES event (event_id),
  text TEXT NOT NULL,
  required INTEGER NOT NULL,
  position INTEGER NOT NULL,
  UNIQUE (event_id, position)
);
CREATE TABLE IF NOT EXISTS guest (
  guest_id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL REFERENCES event (event_id),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  email_key TEXT NOT NULL,
  is_organizer INTEGER NOT NULL DEFAULT 0,
  joined_at TEXT NOT NULL,
  UNIQUE (event_id, email_key)
);
CREATE TABLE IF NOT EXISTS answer (
  answer_id TEXT PRIMARY KEY,
  guest_id TEXT NOT NULL REFERENCES guest (guest_id),
  question_id TEXT NOT NULL REFERENCES question (question_id),
  text TEXT NOT NULL,
  UNIQUE (guest_id, question_id)
);
CREATE TABLE IF NOT EXISTS "match" (
  giver_guest_id TEXT PRIMARY KEY REFERENCES guest (guest_id),
  recipient_guest_id TEXT NOT NULL UNIQUE REFERENCES guest (guest_id),
  drawn_at TEXT NOT NULL,
  CHECK (giver_guest_id <> recipient_guest_id)
);
CREATE TABLE IF NOT EXISTS link_secret (
  secret TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('organizer', 'guest', 'removed')),
  subject_id TEXT,
  created_at TEXT NOT NULL,
  event_id TEXT
);
`;

// Owner request 2026-12-24 (several events): upgrades a data file from the
// one-event version in place, once. The event gains event_date; each link
// secret gains event_id (a guest's from its guest, the rest from the one
// event); a guest's email becomes unique per event, which SQLite can only
// change by rebuilding the table. Runs with foreign keys off, inside one
// transaction, and checks the keys before committing.
const columnsOf = (db, table) => db.prepare(`PRAGMA table_info("${table}")`).all().map((row) => row.name);

function upgrade(db) {
  const needsDate = !columnsOf(db, 'event').includes('event_date');
  const needsSecretEvent = !columnsOf(db, 'link_secret').includes('event_id');
  const guestSql = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'guest'").get().sql;
  const needsGuestRebuild = /email_key TEXT NOT NULL UNIQUE/.test(guestSql);
  if (!needsDate && !needsSecretEvent && !needsGuestRebuild) {
    return;
  }
  db.exec('PRAGMA foreign_keys = OFF');
  db.exec('BEGIN IMMEDIATE');
  try {
    if (needsDate) {
      db.exec('ALTER TABLE event ADD COLUMN event_date TEXT');
    }
    if (needsSecretEvent) {
      db.exec('ALTER TABLE link_secret ADD COLUMN event_id TEXT');
      db.exec("UPDATE link_secret SET event_id = (SELECT event_id FROM guest WHERE guest_id = link_secret.subject_id) WHERE kind = 'guest'");
      db.exec('UPDATE link_secret SET event_id = (SELECT event_id FROM event ORDER BY rowid LIMIT 1) WHERE event_id IS NULL');
    }
    if (needsGuestRebuild) {
      db.exec(`CREATE TABLE guest_new (
  guest_id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL REFERENCES event (event_id),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  email_key TEXT NOT NULL,
  is_organizer INTEGER NOT NULL DEFAULT 0,
  joined_at TEXT NOT NULL,
  UNIQUE (event_id, email_key)
)`);
      db.exec('INSERT INTO guest_new (rowid, guest_id, event_id, name, email, email_key, is_organizer, joined_at) SELECT rowid, guest_id, event_id, name, email, email_key, is_organizer, joined_at FROM guest');
      db.exec('DROP TABLE guest');
      db.exec('ALTER TABLE guest_new RENAME TO guest');
    }
    if (db.prepare('PRAGMA foreign_key_check').get()) {
      throw new Error('the data file upgrade left a broken reference');
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  } finally {
    db.exec('PRAGMA foreign_keys = ON');
  }
}

const failure = (step, code, message) => ({ ok: false, step, error: Object.assign(new Error(message), { code }) });

// NFR8.1 (U2 reliability-design.md): VACUUM rewrites the file so deleted
// rows leave its free pages, then a truncating checkpoint empties the -wal
// file. VACUUM throws on failure; the checkpoint does not throw when blocked,
// so a busy result or fewer frames copied than logged is a failure too.
// Returns { ok: true } or { ok: false, step: 'vacuum' | 'checkpoint', error }.
export function runCompaction({ vacuum, checkpoint }) {
  try {
    vacuum();
  } catch (error) {
    return { ok: false, step: 'vacuum', error };
  }
  let row;
  try {
    row = checkpoint();
  } catch (error) {
    return { ok: false, step: 'checkpoint', error };
  }
  if (row.busy !== 0) {
    return failure('checkpoint', 'SQLITE_BUSY', 'the checkpoint was blocked');
  }
  if (row.log !== row.checkpointed) {
    return failure('checkpoint', 'CHECKPOINT_INCOMPLETE', 'the checkpoint did not copy every frame');
  }
  return { ok: true };
}

export function openStore(path) {
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  // NFR7.1: write-ahead log with full sync, so an accepted change is on disk.
  db.exec('PRAGMA journal_mode = WAL');
  db.exec('PRAGMA synchronous = FULL');
  db.exec('PRAGMA foreign_keys = ON');
  db.exec(`PRAGMA busy_timeout = ${BUSY_TIMEOUT_MS}`);
  // NFR8.1 defence in depth: deleted content is overwritten with zeros.
  db.exec('PRAGMA secure_delete = ON');
  db.exec(SCHEMA);
  upgrade(db);

  // Prepared statements are made once and reused (performance-design.md).
  const statements = new Map();
  const prepare = (sql) => {
    let statement = statements.get(sql);
    if (!statement) {
      statement = db.prepare(sql);
      statements.set(sql, statement);
    }
    return statement;
  };

  let inTx = false;

  return {
    run(sql, ...params) {
      return prepare(sql).run(...params);
    },
    get(sql, ...params) {
      return prepare(sql).get(...params);
    },
    all(sql, ...params) {
      return prepare(sql).all(...params);
    },
    // NFR7.2, NFR10.1: BEGIN IMMEDIATE takes the write lock before reading,
    // so writers queue and each sees the state the previous one left. `fn`
    // must be synchronous; any throw rolls everything back.
    inTransaction(fn) {
      if (inTx) {
        throw new Error('inTransaction cannot be nested');
      }
      db.exec('BEGIN IMMEDIATE');
      inTx = true;
      try {
        const result = fn();
        if (result && typeof result.then === 'function') {
          result.then(undefined, () => {}); // its outcome no longer matters
          throw new TypeError('inTransaction fn must be synchronous, but it returned a promise');
        }
        db.exec('COMMIT');
        return result;
      } catch (error) {
        if (db.isTransaction) {
          db.exec('ROLLBACK');
        }
        throw error;
      } finally {
        inTx = false;
      }
    },
    // Runs outside any transaction: after the delete event transaction and
    // at every start (BR5.1, NFR8.1).
    compact() {
      return runCompaction({
        vacuum: () => db.exec('VACUUM'),
        checkpoint: () => db.prepare('PRAGMA wal_checkpoint(TRUNCATE)').get()
      });
    },
    close() {
      db.close();
    }
  };
}
