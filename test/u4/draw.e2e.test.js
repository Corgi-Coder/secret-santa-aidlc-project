// U4 end-to-end organizer path (code-generation plan Step 15): the real
// src/server.js as a child process with temporary settings. The organizer
// creates the event with a required question; two guests join and the bar
// says too few; a third joins and the bar says "3 people are in."; the
// organizer adds a later required question that the third guest never
// answers; the confirmation page counts 1 person missing an answer; the
// draw runs; S2 is locked with no matches; a second draw and a late join are
// refused; each guest's link shows their match, with "(No answer)" where it
// applies.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import net from 'node:net';
import { postForm, saveJson, valueOf, decode, assertNoPairings } from './helpers.js';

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
  dir = await mkdtemp(join(tmpdir(), 'santa-u4-e2e-'));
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
const barStatus = (page) => page.match(/data-testid="draw-status">([^<]*)</)?.[1];
const personalPath = (response) => response.headers.get('location').replace(/\/welcome$/, '');

test('the organizer starts the draw once, after the rules, end to end (US4.1, US4.2, US4.4, US4.5)', async () => {
  // The organizer sets up the event with one required question.
  const created = await postForm(`${baseUrl}/events`, { name: 'Office Party', giftExpectations: 'Spend about $25.', takingPart: 'no' });
  assert.equal(created.status, 303);
  const first = await text(`${baseUrl}${created.headers.get('location')}`);
  const organizerLink = valueOf(first, 'organizer-link-input');
  const eventLink = valueOf(first, 'event-link-input');
  const hobbies = await (await saveJson(`${organizerLink}/questions`, 'POST', { text: 'Hobbies?', required: true })).json();

  // US4.1: two guests join; the bar says too few, the button is disabled.
  const links = {};
  for (const [name, email, hobby] of [['Ana Alpha', 'ana@example.com', 'Chess'], ['Ben Bravo', 'ben@example.com', 'Golf']]) {
    const joined = await postForm(`${eventLink}/join`, { name, email, [`answer-${hobbies.questionId}`]: hobby });
    assert.equal(joined.status, 303);
    links[name] = personalPath(joined);
  }
  const tooFew = await text(organizerLink);
  assert.equal(barStatus(tooFew), 'At least 3 people must join first');
  assert.match(tooFew, /disabled aria-describedby="draw-status" data-testid="start-draw-button"/);
  assert.equal((await postForm(`${organizerLink}/draw`, {})).status, 409, 'the draw is refused with 2');

  // A third guest joins; the bar says "3 people are in."
  const cy = await postForm(`${eventLink}/join`, { name: 'Cy Charlie', email: 'cy@example.com', [`answer-${hobbies.questionId}`]: 'Running' });
  assert.equal(cy.status, 303);
  links['Cy Charlie'] = personalPath(cy);
  assert.equal(barStatus(await text(organizerLink)), '3 people are in.');

  // A later required question: Ana and Ben answer it on S5, Cy never does.
  const size = await (await saveJson(`${organizerLink}/questions`, 'POST', { text: 'Size?', required: true })).json();
  for (const [name, value] of [['Ana Alpha', 'M'], ['Ben Bravo', 'L']]) {
    assert.equal((await saveJson(`${baseUrl}${links[name]}/fields/answer-${size.questionId}`, 'PATCH', { value })).status, 200);
  }

  // US4.2, BR2.2: the dialog and the confirmation page count 1 person.
  const oneMissing = "1 person hasn't answered every required question. Their giver will see (No answer).";
  const ready = await text(organizerLink);
  assert.match(ready, /<h2 id="start-draw-title">Start the draw\?<\/h2>/);
  assert.ok(ready.includes(oneMissing));
  const confirm = await text(`${organizerLink}/draw`);
  assert.match(confirm, /<h1>Start the draw\?<\/h1>/);
  assert.ok(confirm.includes('3 people will each get someone to buy for.'));
  assert.ok(confirm.includes(oneMissing));
  assert.ok(!confirm.includes('Cy Charlie'), 'the count only, no name');

  // The draw runs; S2 is locked with no matches.
  const drawn = await postForm(`${organizerLink}/draw`, {});
  assert.equal(drawn.status, 303);
  const locked = await text(organizerLink);
  assert.equal(barStatus(locked), 'The draw has started. Everything is locked.');
  assert.ok(!locked.includes('data-testid="start-draw-button"'));
  assertNoPairings(locked, Object.keys(links));

  // A second draw and a late join are refused.
  const again = await postForm(`${organizerLink}/draw`, {});
  assert.equal(again.status, 409);
  assert.equal(barStatus(decode(await again.text())), 'The draw has started. Everything is locked.');
  const late = await postForm(`${eventLink}/join`, { name: 'Dee Delta', email: 'dee@example.com', [`answer-${hobbies.questionId}`]: 'x', [`answer-${size.questionId}`]: 'S' });
  assert.equal(late.status, 409);
  assert.ok(decode(await late.text()).includes('The draw has started, so joining is closed.'));

  // Each guest's link shows their match; Cy's giver sees (No answer) for Size.
  const recipients = [];
  for (const [name, path] of Object.entries(links)) {
    const page = await text(`${baseUrl}${path}`);
    const recipient = page.match(/You are buying for: ([A-Za-z ]+)</)?.[1];
    assert.ok(recipient && recipient !== name && links[recipient], `${name} buys for ${recipient}`);
    const sizeAnswer = page.match(/<dt>Size\?<\/dt><dd class="typed-text">([^<]*)<\/dd>/)?.[1];
    assert.equal(sizeAnswer, recipient === 'Cy Charlie' ? '(No answer)' : { 'Ana Alpha': 'M', 'Ben Bravo': 'L' }[recipient], `${name}'s match page`);
    recipients.push(recipient);
  }
  assert.deepEqual(recipients.sort(), Object.keys(links).sort());
});
