// Reliability (NFR7.1-NFR7.3; reliability-design.md): one transaction per
// request, so a fault part-way changes nothing, and an accepted save is on
// disk before its answer.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { startTestApp, createEventVia, seedQuestions, joinAs, postForm, saveJson, snapshot } from './helpers.js';

const fault = { on: null };

// Throws at a named point while fault.on names it: after the first delete
// of a withdrawal, or after the first field of a "Save changes".
function faultyStore(store) {
  return {
    ...store,
    run(sql, ...params) {
      if (fault.on === 'withdraw' && sql.startsWith('DELETE FROM guest')) {
        throw new Error('injected fault after deleting the answers');
      }
      if (fault.on === 'save-changes' && sql.startsWith('UPDATE guest SET email')) {
        throw new Error('injected fault after saving the name');
      }
      return store.run(sql, ...params);
    }
  };
}

let app;
let organizerPath;
let hobbies;
beforeEach(async () => {
  fault.on = null;
  app = await startTestApp({ wrapStore: faultyStore });
  organizerPath = await createEventVia(app, { takingPart: 'no' });
  [hobbies] = seedQuestions(app.store, [{ text: 'Hobbies?', required: true }]);
});
afterEach(async () => {
  await app.close();
});

test('a fault after the first delete of a withdrawal leaves guest, answers, live link and take-part as they were (NFR7.2)', async () => {
  await saveJson(`${app.mainUrl}${organizerPath}/take-part`, 'PUT', { takingPart: true });
  const joined = await postForm(`${app.mainUrl}${organizerPath}/join`, { name: 'Olga', email: 'olga@example.com', [`answer-${hobbies}`]: 'Books' });
  const olga = joined.headers.get('location').replace(/\/welcome$/, '');
  const before = snapshot(app.store);
  fault.on = 'withdraw';
  const response = await postForm(`${app.mainUrl}${olga}/withdraw`, {});
  assert.equal(response.status, 500);
  assert.equal(snapshot(app.store), before);
  assert.equal(app.store.get("SELECT COUNT(*) AS n FROM link_secret WHERE kind = 'guest'").n, 1);
  assert.equal(app.store.get('SELECT organizer_takes_part FROM event').organizer_takes_part, 1);
  fault.on = null;
  assert.equal((await fetch(`${app.mainUrl}${olga}`)).status, 200, 'the entry still opens');
});

test('a fault after the first field of "Save changes" saves none of them (NFR7.3)', async () => {
  const ana = await joinAs(app, { name: 'Ana', email: 'ana@example.com', answers: { [hobbies]: 'Chess' } });
  const before = snapshot(app.store);
  fault.on = 'save-changes';
  const response = await postForm(`${app.mainUrl}${ana}`, { name: 'Ana Changed', email: 'ana2@example.com', [`answer-${hobbies}`]: 'Golf' });
  assert.equal(response.status, 500);
  assert.equal(snapshot(app.store), before);
});

test('an accepted save is in the database file before its answer, and survives a restart (NFR7.1)', async () => {
  const ana = await joinAs(app, { name: 'Ana', email: 'ana@example.com', answers: { [hobbies]: 'Chess' } });
  assert.equal((await saveJson(`${app.mainUrl}${ana}/fields/answer-${hobbies}`, 'PATCH', { value: 'Pottery' })).status, 200);
  const reader = new DatabaseSync(app.settings.dbPath, { readOnly: true });
  try {
    assert.equal(reader.prepare('SELECT text FROM answer').get().text, 'Pottery', 'read by another connection');
  } finally {
    reader.close();
  }
  await app.restart();
  const page = await (await fetch(`${app.mainUrl}${ana}`)).text();
  assert.ok(page.includes('>Pottery</textarea>'));
});
