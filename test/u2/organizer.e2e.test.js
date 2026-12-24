// U2 end-to-end organizer path (code-generation plan Step 18): the real
// src/server.js as a child process with temporary settings. The organizer
// creates the event, saves the expectations, adds two questions (one
// required), a guest joins, the organizer joins in organizer mode, deletes a
// question, starts the draw, sees the locked view and deletes the event; the
// start page then offers S1 again and the backup copy is gone (BR5.1).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtemp, rm, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import net from 'node:net';
import { postForm, valueOf, saveJson } from './helpers.js';

const SERVER = resolve('src/server.js');
const BACKUP = resolve('src/backup.js');

function freePort() {
  return new Promise((done, fail) => {
    const probe = net.createServer();
    probe.once('error', fail);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => done(port));
    });
  });
}

let dir;
let child;
let baseUrl;
let env;
let output = '';
before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'santa-u2-e2e-'));
  const port = await freePort();
  let hostPort = await freePort();
  while (hostPort === port) {
    hostPort = await freePort();
  }
  baseUrl = `http://127.0.0.1:${port}`;
  const clean = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('SANTA_')));
  env = {
    ...clean,
    SANTA_BASE_URL: baseUrl,
    SANTA_PORT: String(port),
    SANTA_HOST_PORT: String(hostPort),
    SANTA_DB_PATH: join(dir, 'santa.db'),
    SANTA_LOG_PATH: join(dir, 'errors.log'),
    SANTA_BACKUP_DIR: join(dir, 'backups')
  };
  child = spawn(process.execPath, [SERVER], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  await new Promise((ready, fail) => {
    const timer = setTimeout(() => fail(new Error(`server did not start: ${output}`)), 10000);
    const onData = (chunk) => {
      output += chunk;
      if (output.includes('Secret Santa is running at')) {
        clearTimeout(timer);
        ready();
      }
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', onData);
    child.on('exit', (code) => fail(new Error(`server exited ${code}: ${output}`)));
  });
});
after(async () => {
  child.removeAllListeners('exit');
  const exited = new Promise((done) => child.once('exit', done));
  child.kill();
  await exited;
  await rm(dir, { recursive: true, force: true });
});

const text = async (url) => (await fetch(url)).text();

test('the organizer sets up, takes part, draws and deletes the event end to end (US1.3-US1.7, US6.3)', async () => {
  // Create the event: S1 then S2.
  assert.match(await text(`${baseUrl}/`), /Create your Secret Santa/);
  const created = await postForm(`${baseUrl}/events`, { name: 'Office Party', giftExpectations: 'Spend about $25.', takingPart: 'no' });
  assert.equal(created.status, 303);
  const organizerPage = await text(`${baseUrl}${created.headers.get('location')}`);
  const organizerLink = valueOf(organizerPage, 'organizer-link-input');
  const eventLink = valueOf(organizerPage, 'event-link-input');

  // Owner request 2026-12-24: several events at once, so the start page
  // still offers the form (BR1.1's one event is replaced).
  assert.match(await text(`${baseUrl}/`), /data-testid="create-event-form"/);

  // W3: save the gift expectations.
  const expectations = await saveJson(`${organizerLink}/expectations`, 'PATCH', { value: 'Spend about $30.' });
  assert.equal(expectations.status, 200);
  assert.deepEqual(await expectations.json(), { value: 'Spend about $30.' });

  // W4: two questions, one required.
  const hobbies = await (await saveJson(`${organizerLink}/questions`, 'POST', { text: 'Hobbies?', required: true })).json();
  const allergies = await (await saveJson(`${organizerLink}/questions`, 'POST', { text: 'Allergies?', required: false })).json();
  assert.equal(hobbies.required, true);
  assert.equal(allergies.required, false);
  assert.match(await text(organizerLink), /data-testid="question-count">2 of 20</);

  // A guest joins through the event link and answers the required question.
  const guestJoined = await postForm(`${eventLink}/join`, { name: 'Ana Alpha', email: 'ana@example.com', [`answer-${hobbies.questionId}`]: 'Chess' });
  assert.equal(guestJoined.status, 303);

  // W5: the organizer says Yes and joins in organizer mode.
  const yes = await saveJson(`${organizerLink}/take-part`, 'PUT', { takingPart: true });
  assert.deepEqual(await yes.json(), { takingPart: true, joined: false });
  assert.match(await text(`${organizerLink}/join`), /Join here so your organizer page knows it&#39;s you\./);
  const organizerJoined = await postForm(`${organizerLink}/join`, { name: 'Olga Organizer', email: 'olga@example.com', [`answer-${hobbies.questionId}`]: 'Books' });
  assert.equal(organizerJoined.status, 303);
  assert.match(organizerJoined.headers.get('location'), /^\/p\/[^/]+\/welcome$/);

  // BR3.1: Who has joined lists both names, alphabetically.
  const withNames = await text(organizerLink);
  assert.match(withNames, /Who has joined: 2 people/);
  assert.ok(withNames.indexOf('Ana Alpha') < withNames.indexOf('Olga Organizer'));
  assert.match(withNames, /You have joined\./);

  // W4 Delete: the optional question goes.
  assert.equal((await saveJson(`${organizerLink}/questions/${allergies.questionId}`, 'DELETE')).status, 204);
  assert.match(await text(organizerLink), /data-testid="question-count">1 of 20</);

  // U4 BR1.1: the draw needs at least 3, so a third person joins.
  assert.equal((await postForm(`${eventLink}/join`, { name: 'Ben Bravo', email: 'ben@example.com', [`answer-${hobbies.questionId}`]: 'Golf' })).status, 303);

  // Draw; S2 shows the locked view and a change is refused.
  assert.equal((await postForm(`${organizerLink}/draw`, {})).status, 303);
  const locked = await text(organizerLink);
  assert.match(locked, /The draw has started\. Everything is locked\./);
  assert.match(locked, /data-testid="question-list-locked"/);
  assert.match(locked, /data-testid="gift-expectations-text">Spend about \$30\.</);
  const refused = await saveJson(`${organizerLink}/expectations`, 'PATCH', { value: 'Changed' });
  assert.equal(refused.status, 409);
  assert.equal((await refused.json()).reason, 'drawn');

  // W6: a backup copy exists; deleting removes the data and the copy.
  execFileSync(process.execPath, [BACKUP], { cwd: dir, env });
  assert.equal((await readdir(join(dir, 'backups'))).length, 1);
  assert.match(await text(`${organizerLink}/delete`), /This removes 3 guests, their answers, the questions, the draw and every link\. It can&#39;t be undone\./);
  const deleted = await postForm(`${organizerLink}/delete`, {});
  assert.equal(deleted.status, 303);
  assert.equal(deleted.headers.get('location'), '/');
  assert.deepEqual(await readdir(join(dir, 'backups')), []);

  // The old links are gone and the start page offers S1 again.
  assert.equal((await fetch(organizerLink)).status, 404);
  assert.equal((await fetch(eventLink)).status, 404);
  assert.match(await text(`${baseUrl}/`), /Create your Secret Santa/);
});
