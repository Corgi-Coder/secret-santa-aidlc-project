// Shared test helpers for U1 (NFR12.3): a real app on port 0 with a temporary
// database and log, a fixed random source (NFR12.2) and seeded questions
// (U2 builds the question editor).
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import http from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const TEST_BASE_URL = 'http://santa.example.test';

// A random source whose float() walks through `seq` in a loop and whose
// bytes(n) are built from the same sequence, so every run is repeatable.
export function fixedRandom(seq) {
  if (!Array.isArray(seq) || seq.length === 0) {
    throw new TypeError('fixedRandom needs a non-empty array of numbers in [0, 1)');
  }
  let index = 0;
  const float = () => {
    const value = seq[index % seq.length];
    index += 1;
    return value;
  };
  return {
    float,
    bytes(count) {
      const buffer = Buffer.alloc(count);
      for (let i = 0; i < count; i += 1) {
        buffer[i] = Math.floor(float() * 256);
      }
      return buffer;
    }
  };
}

// Inserts questions for the stored event, in list order (position 1..n).
export function seedQuestions(store, list) {
  const event = store.get('SELECT event_id FROM event');
  if (!event) {
    throw new Error('seedQuestions needs an event first');
  }
  const ids = [];
  list.forEach((question, index) => {
    const questionId = randomBytes(16).toString('base64url');
    store.run(
      'INSERT INTO question (question_id, event_id, text, required, position) VALUES (?, ?, ?, ?, ?)',
      questionId,
      event.event_id,
      question.text,
      question.required ? 1 : 0,
      index + 1
    );
    ids.push(questionId);
  });
  return ids;
}

// Starts the whole app (both listeners) on free ports with a fresh temporary
// folder for its database, log and backups. `wrapStore` lets a test inject a
// fault into the store the app uses.
export async function startTestApp(options = {}) {
  const { openStore } = await import('../../../src/store.js');
  const { createApp } = await import('../../../src/server.js');
  const { createLog } = await import('../../../src/log.js');
  const { createSecureRandom } = await import('../../../src/random.js');

  const dir = await mkdtemp(join(tmpdir(), 'santa-u1-'));
  const settings = {
    baseUrl: options.baseUrl ?? TEST_BASE_URL,
    host: '127.0.0.1',
    port: 0,
    hostPort: 0,
    dbPath: join(dir, 'santa.db'),
    logPath: join(dir, 'errors.log'),
    backupDir: join(dir, 'backups')
  };
  const store = openStore(settings.dbPath);
  const appStore = options.wrapStore ? options.wrapStore(store) : store;
  const app = createApp({
    settings,
    store: appStore,
    random: options.random ?? createSecureRandom(),
    log: createLog(settings.logPath)
  });
  const { mainUrl, hostUrl } = await app.listen();
  return {
    mainUrl,
    hostUrl,
    baseUrl: settings.baseUrl,
    dir,
    store,
    settings,
    servers: { main: app.mainServer, host: app.hostServer },
    async readLog() {
      try {
        return await readFile(settings.logPath, 'utf8');
      } catch {
        return '';
      }
    },
    async close() {
      await app.close();
      store.close();
      await rm(dir, { recursive: true, force: true });
    }
  };
}

// Sends a URL-encoded form with no browser headers and never follows redirects.
export function postForm(url, fields, headers = {}) {
  return fetch(url, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'content-type': 'application/x-www-form-urlencoded', ...headers },
    body: new URLSearchParams(fields).toString()
  });
}

// A raw HTTP request, for exact paths (no "/../" clean-up) and headers that
// fetch will not send, such as Host. Resolves { status, headers, body }.
export function rawRequest(baseUrl, { method = 'GET', path = '/', headers = {}, body } = {}) {
  const target = new URL(baseUrl);
  return new Promise((resolve, reject) => {
    const request = http.request(
      { host: target.hostname, port: target.port, method, path, headers, agent: false },
      (response) => {
        const chunks = [];
        response.on('data', (chunk) => chunks.push(chunk));
        response.on('end', () =>
          resolve({ status: response.statusCode, headers: response.headers, body: Buffer.concat(chunks).toString('utf8') })
        );
        response.on('error', reject);
      }
    );
    request.on('error', reject);
    request.end(body);
  });
}

// Reads the value attribute of the element with the given data-testid.
export function valueOf(html, testId) {
  const pattern = new RegExp(`<[^>]*data-testid="${testId}"[^>]*>`);
  const tag = html.match(pattern);
  if (!tag) {
    return null;
  }
  const value = tag[0].match(/value="([^"]*)"/);
  return value ? value[1] : null;
}

// Creates the event through the real form and returns the organizer path.
export async function createEventVia(app, fields = {}) {
  const response = await postForm(`${app.mainUrl}/events`, {
    name: 'Office Party 2026',
    giftExpectations: 'Spend about $25.',
    takingPart: 'no',
    ...fields
  });
  if (response.status !== 303) {
    throw new Error(`create event answered ${response.status}`);
  }
  return response.headers.get('location');
}

// Joins through the real form and returns the welcome path.
export async function joinVia(app, eventId, fields) {
  const response = await postForm(`${app.mainUrl}/e/${eventId}/join`, fields);
  if (response.status !== 303) {
    throw new Error(`join answered ${response.status}`);
  }
  return response.headers.get('location');
}

export function currentEventId(store) {
  return store.get('SELECT event_id FROM event').event_id;
}
