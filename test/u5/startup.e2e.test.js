// Start-up and end to end (BR3.1, NFR11.2, NFR7.1; observability-design.md):
// the real src/server.js as a child process. A fresh start says no event is
// set up; after an event exists, a restart prints the organizer link and
// the hosting-computer address, the host page shows the same link, a row of
// S2's link list gives a working personal link (revision 2), and /organizer
// on the main port is S7a.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import net from 'node:net';
import { postForm, rawRequest, valueOf, decode } from './helpers.js';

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
let port;
let hostPort;
let baseUrl;
let child;

// Starts the server and resolves its standard output once the line after
// the running line has arrived.
function startServer() {
  const clean = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('SANTA_')));
  child = spawn(process.execPath, [SERVER], {
    cwd: dir,
    env: {
      ...clean,
      SANTA_BASE_URL: baseUrl,
      SANTA_PORT: String(port),
      SANTA_HOST_PORT: String(hostPort),
      SANTA_DB_PATH: join(dir, 'santa.db'),
      SANTA_LOG_PATH: join(dir, 'errors.log'),
      SANTA_BACKUP_DIR: join(dir, 'backups')
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let stdout = '';
  let stderr = '';
  return new Promise((ready, fail) => {
    const timer = setTimeout(() => fail(new Error(`no start-up lines: ${stdout}${stderr}`)), 10000);
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
      if (/Organizer link \(keep this private\)[^\n]*\n[^\n]*\n|No event is set up yet[^\n]*\n/.test(stdout)) {
        clearTimeout(timer);
        ready(stdout);
      }
    });
    child.on('exit', (code) => fail(new Error(`server exited ${code}: ${stdout}${stderr}`)));
  });
}

async function stopServer() {
  child.removeAllListeners('exit');
  const exited = new Promise((done) => child.once('exit', done));
  child.kill();
  await exited;
}

const lines = (output) => output.trim().split(/\r?\n/);

before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'santa-u5-e2e-'));
  port = await freePort();
  hostPort = await freePort();
  while (hostPort === port) {
    hostPort = await freePort();
  }
  baseUrl = `http://127.0.0.1:${port}`;
});
after(async () => {
  if (child && child.exitCode === null) {
    await stopServer();
  }
  await rm(dir, { recursive: true, force: true, maxRetries: 5 });
});

test('start-up lines, restart, host page, lookup and the main-port /organizer, end to end (BR3.1, NFR11.2, NFR7.1)', async () => {
  // 1. A fresh database: the running line, then where to create an event.
  const first = lines(await startServer());
  assert.ok(first[0].startsWith(`Secret Santa is running at ${baseUrl} `), first[0]);
  assert.equal(first[1], `No event is set up yet. Create one at ${baseUrl}/`);
  assert.equal(first.length, 2);

  // 2. Create an event, two guests join, then restart.
  const created = await postForm(`${baseUrl}/events`, { name: 'Family Christmas 2026', giftExpectations: '', takingPart: 'no' });
  assert.equal(created.status, 303);
  const organizerPath = created.headers.get('location');
  const organizerLink = `${baseUrl}${organizerPath}`;
  const eventLink = valueOf(await (await fetch(organizerLink)).text(), 'event-link-input');
  for (const [name, email] of [['Ana Alpha', 'ana@example.com'], ['Ben Bravo', 'ben@example.com']]) {
    assert.equal((await postForm(`${eventLink}/join`, { name, email })).status, 303);
  }
  assert.ok(!first.join('\n').includes(organizerPath), 'nothing is printed when the event is created (Q3)');
  await stopServer();

  const second = lines(await startServer());
  assert.ok(second[0].startsWith('Secret Santa is running at'));
  assert.equal(second[1], `Organizer link (keep this private): ${organizerLink}`);
  assert.equal(second[2], `On this computer you can also open http://127.0.0.1:${hostPort}/organizer`);
  const log = await readFile(join(dir, 'errors.log'), 'utf8').catch(() => '');
  assert.ok(!log.includes(organizerPath.split('/')[2]), 'the error log holds no secret');

  // 3. The host page on that port shows the same organizer link.
  const hostPage = await rawRequest(`http://127.0.0.1:${hostPort}`, { path: '/organizer' });
  assert.equal(hostPage.status, 200);
  assert.ok(decode(hostPage.body).includes('Opened on the hosting computer.'));
  assert.equal(valueOf(hostPage.body, 'organizer-link-input'), organizerLink);

  // 4. On S2, Ana's row in "Lost a link?" holds a link that opens her entry
  // (revision 2, BR1.1: the list replaces the lookup).
  const s2 = await (await fetch(organizerLink)).text();
  const row = s2.match(/<li class="question-row guest-link-row"[^>]*>\s*<span class="question-number" aria-hidden="true">\d+<\/span>\s*<p class="guest-link-name">Ana Alpha \(ana@example\.com\)<\/p>[\s\S]*?<\/li>/)?.[0];
  assert.ok(row, 'Ana has a row in the list');
  const link = row.match(/<input id="guest-link-\d+" type="text" readonly value="([^"]+)"/)?.[1];
  assert.ok(link?.startsWith(`${baseUrl}/p/`), link);
  const entry = await (await fetch(link)).text();
  assert.ok(entry.includes('value="Ana Alpha"'), 'the link opens her entry');
  assert.equal((await fetch(`${organizerLink}/guests/x/link`)).status, 404, 'the old lookup address is gone');

  // 5. /organizer on the main port is S7a.
  const mainOrganizer = await fetch(`${baseUrl}/organizer`);
  assert.equal(mainOrganizer.status, 404);
  assert.ok((await mainOrganizer.text()).includes("We couldn't find that link."));
});
