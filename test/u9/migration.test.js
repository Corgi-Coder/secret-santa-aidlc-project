// Owner request 2026-12-24: a data file from the one-event version opens in
// the several-events version with nothing lost: the event gains an empty
// party date, every link secret is tied to the event, and an email is unique
// per event instead of across the file.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { openStore } from '../../src/store.js';

const OLD_SCHEMA = `
CREATE TABLE event (event_id TEXT PRIMARY KEY, name TEXT NOT NULL, gift_expectations TEXT NOT NULL DEFAULT '', organizer_takes_part INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'drawn')), created_at TEXT NOT NULL);
CREATE TABLE question (question_id TEXT PRIMARY KEY, event_id TEXT NOT NULL REFERENCES event (event_id), text TEXT NOT NULL, required INTEGER NOT NULL, position INTEGER NOT NULL, UNIQUE (event_id, position));
CREATE TABLE guest (guest_id TEXT PRIMARY KEY, event_id TEXT NOT NULL REFERENCES event (event_id), name TEXT NOT NULL, email TEXT NOT NULL, email_key TEXT NOT NULL UNIQUE, is_organizer INTEGER NOT NULL DEFAULT 0, joined_at TEXT NOT NULL);
CREATE TABLE answer (answer_id TEXT PRIMARY KEY, guest_id TEXT NOT NULL REFERENCES guest (guest_id), question_id TEXT NOT NULL REFERENCES question (question_id), text TEXT NOT NULL, UNIQUE (guest_id, question_id));
CREATE TABLE "match" (giver_guest_id TEXT PRIMARY KEY REFERENCES guest (guest_id), recipient_guest_id TEXT NOT NULL UNIQUE REFERENCES guest (guest_id), drawn_at TEXT NOT NULL, CHECK (giver_guest_id <> recipient_guest_id));
CREATE TABLE link_secret (secret TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK (kind IN ('organizer', 'guest', 'removed')), subject_id TEXT, created_at TEXT NOT NULL);
INSERT INTO event VALUES ('ev1', 'Old Party', 'Be kind', 0, 'open', '2026-12-01T00:00:00.000Z');
INSERT INTO question VALUES ('q1', 'ev1', 'Colour?', 1, 1);
INSERT INTO guest VALUES ('g1', 'ev1', 'Ann', 'ann@example.com', 'ann@example.com', 0, '2026-12-01T01:00:00.000Z');
INSERT INTO answer VALUES ('a1', 'g1', 'q1', 'Green');
INSERT INTO link_secret VALUES ('org-secret', 'organizer', NULL, '2026-12-01T00:00:00.000Z');
INSERT INTO link_secret VALUES ('ann-secret', 'guest', 'g1', '2026-12-01T01:00:00.000Z');
INSERT INTO link_secret VALUES ('gone-secret', 'removed', 'g0', '2026-12-01T00:30:00.000Z');
`;

test('a one-event data file is upgraded in place with nothing lost', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'santa-u9-migrate-'));
  const path = join(dir, 'santa.db');
  try {
    const old = new DatabaseSync(path);
    old.exec(OLD_SCHEMA);
    old.close();

    const store = openStore(path);
    try {
      assert.deepEqual({ ...store.get('SELECT name, event_date FROM event') }, { name: 'Old Party', event_date: null });
      assert.equal(store.get('SELECT text FROM answer WHERE answer_id = ?', 'a1').text, 'Green');
      const secrets = store.all('SELECT secret, event_id FROM link_secret ORDER BY secret').map((row) => ({ ...row }));
      assert.deepEqual(secrets, [
        { secret: 'ann-secret', event_id: 'ev1' },
        { secret: 'gone-secret', event_id: 'ev1' },
        { secret: 'org-secret', event_id: 'ev1' }
      ]);
      // Email unique per event now: the same email may join another event.
      store.run("INSERT INTO event (event_id, name, organizer_takes_part, created_at) VALUES ('ev2', 'New', 0, 'x')");
      store.run("INSERT INTO guest VALUES ('g2', 'ev2', 'Ann', 'ann@example.com', 'ann@example.com', 0, 'x')");
      assert.throws(() => store.run("INSERT INTO guest VALUES ('g3', 'ev1', 'Ann', 'ann@example.com', 'ann@example.com', 0, 'x')"), /UNIQUE/);
      assert.equal(store.get('PRAGMA foreign_key_check'), undefined, 'answers still point at their guests');
    } finally {
      store.close();
    }
    const again = openStore(path); // opening twice changes nothing more
    assert.equal(again.get('SELECT COUNT(*) AS n FROM guest').n, 2);
    again.close();
  } finally {
    await rm(dir, { recursive: true, force: true, maxRetries: 5 });
  }
});
