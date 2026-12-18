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
  created_at TEXT NOT NULL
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
  email_key TEXT NOT NULL UNIQUE,
  is_organizer INTEGER NOT NULL DEFAULT 0,
  joined_at TEXT NOT NULL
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
  created_at TEXT NOT NULL
);
`;

export function openStore(path) {
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  // NFR7.1: write-ahead log with full sync, so an accepted change is on disk.
  db.exec('PRAGMA journal_mode = WAL');
  db.exec('PRAGMA synchronous = FULL');
  db.exec('PRAGMA foreign_keys = ON');
  db.exec(`PRAGMA busy_timeout = ${BUSY_TIMEOUT_MS}`);
  db.exec(SCHEMA);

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
    close() {
      db.close();
    }
  };
}
