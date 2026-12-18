// WF8 Unexpected fault and start-up failures (BR5.7, NFR7.2-NFR7.4, NFR11).
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import net from 'node:net';
import { startTestApp, postForm, createEventVia, currentEventId, joinVia, seedQuestions } from './helpers/index.js';
import { createLog, redactPath } from '../../src/log.js';

const SERVER = resolve('src/server.js');
const fault = { on: null };

// Throws at a named point while fault.on names it.
function faultyStore(store) {
  return {
    ...store,
    run(sql, ...params) {
      if (fault.on === 'guest-secret' && sql.startsWith('INSERT INTO link_secret') && params[1] === 'guest') {
        throw new Error('injected fault while saving Zelda Faultfinder');
      }
      return store.run(sql, ...params);
    },
    get(sql, ...params) {
      if (fault.on === 'resolve' && sql.includes('FROM link_secret')) {
        throw new TypeError('injected fault reading a secret');
      }
      return store.get(sql, ...params);
    }
  };
}

let app;
beforeEach(async () => {
  fault.on = null;
  app = await startTestApp({ wrapStore: faultyStore });
});
afterEach(async () => {
  await app.close();
});

test('a fault mid-join answers 500 with a reference, rolls back, and logs no personal data (WF8, NFR7.2, NFR11.1)', async () => {
  await createEventVia(app);
  const eventId = currentEventId(app.store);
  const [questionId] = seedQuestions(app.store, [{ text: 'Hobbies?', required: true }]);
  fault.on = 'guest-secret';
  const response = await postForm(`${app.mainUrl}/e/${eventId}/join`, {
    name: 'Zelda Faultfinder',
    email: 'zelda@example.com',
    [`answer-${questionId}`]: 'secret-hobby-xyz'
  });
  assert.equal(response.status, 500);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const page = await response.text();
  assert.ok(page.includes('Something went wrong. Try again.'));
  const reference = page.match(/Reference: ([0-9a-f]{8})/);
  assert.ok(reference, 'reference id shown');
  assert.ok(!page.includes('injected') && !page.includes(' at '), 'no details for the browser (NFR11.4)');
  // Nothing of the join was kept.
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM guest').n, 0);
  assert.equal(app.store.get('SELECT COUNT(*) AS n FROM answer').n, 0);
  assert.equal(app.store.get("SELECT COUNT(*) AS n FROM link_secret WHERE kind = 'guest'").n, 0);
  const log = await app.readLog();
  const lines = log.trim().split('\n');
  assert.equal(lines.length, 1);
  const fields = lines[0].split('\t');
  assert.match(fields[0], /^\d{4}-\d{2}-\d{2}T/);
  assert.equal(fields[1], reference[1]);
  assert.equal(fields[2], 'POST');
  assert.equal(fields[3], '/e/***/join');
  assert.equal(fields[4], 'failed');
  assert.equal(fields[5], 'Error');
  assert.match(fields[6], /at /);
  for (const forbidden of ['Zelda', 'Faultfinder', 'zelda@example.com', 'secret-hobby-xyz', 'injected', eventId]) {
    assert.ok(!log.includes(forbidden), `log contains ${forbidden}`);
  }
});

test('a fault on a /p/ request logs the address with the secret as *** (BR2.5, NFR11.1)', async () => {
  await createEventVia(app);
  const welcome = await joinVia(app, currentEventId(app.store), { name: 'Ana Alpha', email: 'ana@example.com' });
  const secret = welcome.split('/')[2];
  fault.on = 'resolve';
  const response = await fetch(`${app.mainUrl}${welcome}?x=1`);
  assert.equal(response.status, 500);
  assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
  const log = await app.readLog();
  assert.ok(log.includes('\tGET\t/p/***/welcome\tfailed\tTypeError\t'));
  assert.ok(!log.includes(secret));
  assert.ok(!log.includes('Ana'));
});

test('redactPath hides the secret or id after o, p and e and drops the query', () => {
  assert.equal(redactPath('/o/abc/draw'), '/o/***/draw');
  assert.equal(redactPath('/p/abc'), '/p/***');
  assert.equal(redactPath('/e/abc/join?name=Ana'), '/e/***/join');
  assert.equal(redactPath('/site.css?v=1'), '/site.css');
  assert.equal(redactPath('/'), '/');
});

test('when the log file cannot be written the line goes to the error stream instead', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'santa-log-'));
  try {
    await mkdir(join(dir, 'is-a-folder'));
    const written = [];
    const log = createLog(join(dir, 'is-a-folder'), { stderr: { write: (text) => written.push(text) } });
    log.error({ requestId: 'abcd1234', method: 'GET', path: '/p/secret', error: new RangeError('Ana') });
    assert.equal(written.length, 1);
    assert.match(written[0], /\tGET\t\/p\/\*\*\*\tfailed\tRangeError\t/);
    assert.ok(!written[0].includes('Ana'));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

// Runs the real server with only the given SANTA_* settings.
function runServer(env, cwd) {
  const clean = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('SANTA_')));
  return new Promise((resolvePromise) => {
    const child = spawn(process.execPath, [SERVER], { cwd, env: { ...clean, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    const timer = setTimeout(() => child.kill(), 10000);
    child.on('exit', (code) => {
      clearTimeout(timer);
      resolvePromise({ code, stdout, stderr });
    });
  });
}

test('start-up without a base address exits 1 with a plain message naming it (BR2.4, NFR7.3)', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'santa-start-'));
  try {
    const result = await runServer({}, dir);
    assert.equal(result.code, 1);
    assert.match(result.stderr, /SANTA_BASE_URL/);
    assert.ok(!result.stderr.includes('    at '), 'no stack trace');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('start-up with the port in use exits 1 with a plain message (NFR7.4)', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'santa-start-'));
  const blocker = net.createServer();
  await new Promise((done) => blocker.listen(0, '127.0.0.1', done));
  const busyPort = blocker.address().port;
  try {
    const result = await runServer(
      {
        SANTA_BASE_URL: 'http://127.0.0.1',
        SANTA_PORT: String(busyPort),
        SANTA_HOST_PORT: String(busyPort === 65535 ? busyPort - 1 : busyPort + 1),
        SANTA_DB_PATH: join(dir, 'santa.db'),
        SANTA_LOG_PATH: join(dir, 'errors.log')
      },
      dir
    );
    assert.equal(result.code, 1);
    assert.match(result.stderr, new RegExp(`port ${busyPort} is already in use`));
    assert.match(result.stderr, /SANTA_PORT/);
    assert.ok(!result.stderr.includes('    at '), 'no stack trace');
  } finally {
    blocker.close();
    await rm(dir, { recursive: true, force: true });
  }
});

test('start-up with a data file that cannot be opened exits 1 with a plain message (NFR7.4)', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'santa-start-'));
  try {
    await mkdir(join(dir, 'folder.db'));
    const result = await runServer({ SANTA_BASE_URL: 'http://127.0.0.1', SANTA_DB_PATH: join(dir, 'folder.db') }, dir);
    assert.equal(result.code, 1);
    assert.match(result.stderr, /data file .* could not be opened/);
    assert.ok(!result.stderr.includes('    at '), 'no stack trace');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
