// Shared test helpers for U2 (NFR12.1). Re-exports U1's helpers and adds
// seeded guests, the organizer URL, browser-like JSON saves and a test app
// with its own backup folder, clock and restart.
import { mkdtemp, rm, readFile, mkdir } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export {
  fixedRandom,
  seedQuestions,
  postForm,
  rawRequest,
  valueOf,
  createEventVia,
  joinVia,
  currentEventId,
  TEST_BASE_URL
} from '../u1/helpers/index.js';
export { makeBlocks, realRandom, rotate } from '../u1/helpers/blocks.js';

import { TEST_BASE_URL } from '../u1/helpers/index.js';

// A clock the test can move: now() answers an ISO string, like the app's.
export function movableClock(start = '2026-12-20T10:00:00.000Z') {
  let current = Date.parse(start);
  return {
    now: () => new Date(current).toISOString(),
    advance(ms) {
      current += ms;
    }
  };
}

// Starts the whole app like U1's startTestApp, plus: `backupDir` (default a
// "backups" folder inside the test folder, created empty), `now`, `wrapStore`
// and `random`. `restart()` starts a fresh app over the same store, as a
// restart of the program would.
export async function startTestApp(options = {}) {
  const { openStore } = await import('../../src/store.js');
  const { createApp } = await import('../../src/server.js');
  const { createLog } = await import('../../src/log.js');
  const { createSecureRandom } = await import('../../src/random.js');

  const dir = await mkdtemp(join(tmpdir(), 'santa-u2-'));
  const settings = {
    baseUrl: options.baseUrl ?? TEST_BASE_URL,
    host: '127.0.0.1',
    port: 0,
    hostPort: 0,
    dbPath: join(dir, 'santa.db'),
    logPath: join(dir, 'errors.log'),
    backupDir: options.backupDir ?? join(dir, 'backups')
  };
  if (options.backupDir === undefined) {
    await mkdir(settings.backupDir, { recursive: true });
  }
  const store = openStore(settings.dbPath);
  const appStore = options.wrapStore ? options.wrapStore(store) : store;
  const make = () =>
    createApp({
      settings,
      store: appStore,
      random: options.random ?? createSecureRandom(),
      log: createLog(settings.logPath, { now: options.now }),
      ...(options.now ? { now: options.now } : {})
    });
  let app = make();
  const urls = await app.listen();
  const handle = {
    ...urls,
    baseUrl: settings.baseUrl,
    dir,
    store,
    settings,
    async readLog() {
      try {
        return await readFile(settings.logPath, 'utf8');
      } catch {
        return '';
      }
    },
    async restart() {
      await app.close();
      app = make();
      Object.assign(handle, await app.listen());
    },
    async close() {
      await app.close();
      store.close();
      await rm(dir, { recursive: true, force: true, maxRetries: 5 });
    }
  };
  return handle;
}

// Inserts guests for the stored event; each { name, email?, joinedAt?,
// isOrganizer? }. Returns the guest ids in list order.
export function seedGuests(store, list) {
  const event = store.get('SELECT event_id FROM event');
  if (!event) {
    throw new Error('seedGuests needs an event first');
  }
  return list.map((guest, index) => {
    const guestId = randomBytes(16).toString('base64url');
    const email = guest.email ?? `guest${index}-${guestId.slice(0, 6)}@example.com`;
    store.run(
      'INSERT INTO guest (guest_id, event_id, name, email, email_key, is_organizer, joined_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      guestId,
      event.event_id,
      guest.name,
      email,
      email.toLowerCase(),
      guest.isOrganizer ? 1 : 0,
      guest.joinedAt ?? `2026-12-18T10:00:${String(index).padStart(2, '0')}.000Z`
    );
    return guestId;
  });
}

// The organizer path of the stored event, read from the store.
export function organizerPath(store) {
  const row = store.get("SELECT secret FROM link_secret WHERE kind = 'organizer'");
  return row ? `/o/${row.secret}` : null;
}

export function organizerUrl(app) {
  return `${app.mainUrl}${organizerPath(app.store)}`;
}

// A background save as the page's own script sends it under no-referrer.
export function saveJson(url, method, body, headers = {}) {
  return fetch(url, {
    method,
    redirect: 'manual',
    headers: {
      'content-type': 'application/json',
      'sec-fetch-site': 'same-origin',
      origin: 'null',
      ...headers
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
}
