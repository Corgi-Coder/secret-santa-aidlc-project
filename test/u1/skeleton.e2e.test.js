// The automated half of the skeleton verification: the real src/server.js as
// a child process; organizer creates the event, two guests join through the
// event link, the organizer starts the draw and each guest sees S6 with the
// other as recipient. The by-hand half (a phone through Tailscale Funnel) is
// in unit-test-instructions.md.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import net from 'node:net';
import { postForm, valueOf } from './helpers/index.js';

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
  dir = await mkdtemp(join(tmpdir(), 'santa-e2e-'));
  const port = await freePort();
  let hostPort = await freePort();
  while (hostPort === port) {
    hostPort = await freePort();
  }
  baseUrl = `http://127.0.0.1:${port}`;
  const clean = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('SANTA_')));
  child = spawn(process.execPath, [SERVER], {
    cwd: dir,
    env: {
      ...clean,
      SANTA_BASE_URL: baseUrl,
      SANTA_PORT: String(port),
      SANTA_HOST_PORT: String(hostPort),
      SANTA_DB_PATH: join(dir, 'santa.db'),
      SANTA_LOG_PATH: join(dir, 'errors.log')
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });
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

test('the start-up line names the address and data file and no secret (NFR11.2)', () => {
  const line = output.trim().split('\n')[0];
  assert.equal(line, `Secret Santa is running at ${baseUrl} (listening on 127.0.0.1:${new URL(baseUrl).port}, data ${join(dir, 'santa.db')})`);
});

// U4 BR1.1 raised the draw's minimum from 2 to 3, so three guests join and
// each sees one of the others.
test('organizer creates, three guests join, the draw runs and each guest sees another (skeleton)', async () => {
  // Organizer: S1 then S2.
  assert.equal((await fetch(`${baseUrl}/`)).status, 200);
  const created = await postForm(`${baseUrl}/events`, { name: 'Family Christmas 2026', giftExpectations: 'Spend about $25.', takingPart: 'no' });
  assert.equal(created.status, 303);
  const organizerPage = await (await fetch(`${baseUrl}${created.headers.get('location')}`)).text();
  const organizerLink = valueOf(organizerPage, 'organizer-link-input');
  const eventLink = valueOf(organizerPage, 'event-link-input');
  assert.ok(organizerLink.startsWith(`${baseUrl}/o/`));
  assert.ok(eventLink.startsWith(`${baseUrl}/e/`));

  // Three guests join through the event link and keep their personal links.
  const personalLinks = {};
  const people = [['Ana Alpha', 'ana@example.com'], ['Ben Bravo', 'ben@example.com'], ['Cy Charlie', 'cy@example.com']];
  for (const [name, email] of people) {
    const eventPage = await (await fetch(eventLink)).text();
    assert.ok(eventPage.includes('Join the Secret Santa'));
    const joined = await postForm(`${eventLink}/join`, { name, email });
    assert.equal(joined.status, 303);
    const welcome = await (await fetch(`${baseUrl}${joined.headers.get('location')}`)).text();
    personalLinks[name] = valueOf(welcome, 'personal-link-input');
    assert.ok(personalLinks[name].startsWith(`${baseUrl}/p/`));
  }

  // The organizer starts the draw.
  const drawn = await postForm(`${organizerLink}/draw`, {});
  assert.equal(drawn.status, 303);
  assert.ok((await (await fetch(organizerLink)).text()).includes('The draw has started.'));

  // Each guest's personal link shows S6 with someone else as recipient, and
  // every guest is someone's recipient.
  const recipients = [];
  for (const [name] of people) {
    const page = await (await fetch(personalLinks[name])).text();
    const recipient = page.match(/You are buying for: ([A-Za-z ]+)</)?.[1];
    assert.ok(people.some(([other]) => other === recipient && other !== name), `${name} buys for ${recipient}`);
    assert.ok(page.includes('Keep it secret!'));
    recipients.push(recipient);
  }
  assert.deepEqual([...recipients].sort(), people.map(([name]) => name).sort());

  // The host-only page is not reachable on the main port.
  assert.equal((await fetch(`${baseUrl}/organizer`)).status, 404);
});

test('.gitignore keeps the data, log and backups out of git (NFR8.1)', () => {
  const ignored = execFileSync('git', ['check-ignore', 'data/santa.db', 'data/errors.log', 'data/backups/x.db', 'start-santa.ps1', 'coverage/lcov.info'], {
    encoding: 'utf8'
  });
  assert.deepEqual(ignored.trim().split(/\r?\n/), ['data/santa.db', 'data/errors.log', 'data/backups/x.db', 'start-santa.ps1', 'coverage/lcov.info']);
});
