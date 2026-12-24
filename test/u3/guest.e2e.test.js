// U3 end-to-end guest path (code-generation plan Step 15): the real
// src/server.js as a child process with temporary settings. The organizer
// creates the event with a required question; S3 says "No one has joined
// yet."; a guest joins; the same email in capitals is refused; the guest
// edits an answer on S5, withdraws, sees S7b on the old link and joins
// again with a new link; two more join; the draw runs; the link shows S6
// and a save is refused.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import net from 'node:net';
import { postForm, saveJson, valueOf, decode } from './helpers.js';

const SERVER = resolve('src/server.js');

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
let output = '';
before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'santa-u3-e2e-'));
  const port = await freePort();
  let hostPort = await freePort();
  while (hostPort === port) {
    hostPort = await freePort();
  }
  baseUrl = `http://127.0.0.1:${port}`;
  const clean = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('SANTA_')));
  const env = {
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

const text = async (url) => decode(await (await fetch(url)).text());
const personalPath = (response) => response.headers.get('location').replace(/\/welcome$/, '');

test('a guest joins, edits, withdraws, joins again and sees the match end to end (US2.1, US2.3, US2.6, US3.1, US3.2, US4.4)', async () => {
  // The organizer sets up the event with one required question.
  const created = await postForm(`${baseUrl}/events`, { name: 'Office Party', giftExpectations: 'Spend about $25.', takingPart: 'no' });
  assert.equal(created.status, 303);
  const organizerPage = await (await fetch(`${baseUrl}${created.headers.get('location')}`)).text();
  const organizerLink = valueOf(organizerPage, 'organizer-link-input');
  const eventLink = valueOf(organizerPage, 'event-link-input');
  const hobbies = await (await saveJson(`${organizerLink}/questions`, 'POST', { text: 'Hobbies?', required: true })).json();
  const answer = `answer-${hobbies.questionId}`;

  // US2.1: S3 shows the count line.
  assert.match(await text(eventLink), /No one has joined yet\./);

  // A guest joins; the same email in capitals is refused (US2.3).
  const joined = await postForm(`${eventLink}/join`, { name: 'Ana Alpha', email: 'ana@example.com', [answer]: 'Chess' });
  assert.equal(joined.status, 303);
  const firstLink = personalPath(joined);
  assert.match(await text(eventLink), /1 person has joined so far\./);
  const twice = await postForm(`${eventLink}/join`, { name: 'Ana Again', email: 'ANA@EXAMPLE.COM', [answer]: 'Chess' });
  assert.equal(twice.status, 409);
  assert.ok(decode(await twice.text()).includes('This email has already joined.'));

  // US3.1: the guest edits the answer on S5.
  assert.match(await text(`${baseUrl}${firstLink}`), /Changes save as you go\. The draw hasn't started yet\./);
  const edited = await saveJson(`${baseUrl}${firstLink}/fields/${answer}`, 'PATCH', { value: 'Pottery' });
  assert.deepEqual(await edited.json(), { value: 'Pottery' });
  assert.ok((await text(`${baseUrl}${firstLink}`)).includes('>Pottery</textarea>'));

  // US3.2: withdraw; the old link shows S7b; joining again gives a new link.
  const withdrawn = await postForm(`${baseUrl}${firstLink}/withdraw`, {});
  assert.equal(withdrawn.status, 303);
  assert.match(await text(`${baseUrl}${firstLink}`), /This entry was removed\./);
  assert.match(await text(eventLink), /No one has joined yet\./);
  const rejoined = await postForm(`${eventLink}/join`, { name: 'Ana Alpha', email: 'ana@example.com', [answer]: 'Pottery' });
  assert.equal(rejoined.status, 303);
  const secondLink = personalPath(rejoined);
  assert.notEqual(secondLink, firstLink);
  assert.match(await text(`${baseUrl}${firstLink}`), /This entry was removed\./);

  // Two more join, then the draw.
  for (const [name, email] of [['Ben Bravo', 'ben@example.com'], ['Cy Charlie', 'cy@example.com']]) {
    assert.equal((await postForm(`${eventLink}/join`, { name, email, [answer]: 'Golf' })).status, 303);
  }
  assert.match(await text(eventLink), /3 people have joined so far\./);
  assert.equal((await postForm(`${organizerLink}/draw`, {})).status, 303);

  // US4.4 (U3's share): S6 on the link; edits refused; joining closed.
  assert.match(await text(`${baseUrl}${secondLink}`), /You are buying for: (Ben Bravo|Cy Charlie)/);
  const refused = await saveJson(`${baseUrl}${secondLink}/fields/name`, 'PATCH', { value: 'Changed' });
  assert.equal(refused.status, 409);
  assert.equal((await refused.json()).reason, 'drawn');
  assert.match(await text(eventLink), /The draw has started, so joining is closed\./);
});
