// Shared test helpers for U5 (NFR12.1). Re-exports U4's helpers and adds
// host-port requests, a browser-like JSON read, S2 as a browser reads it,
// guest ids and live secrets from the store, and a store that counts calls
// (reliability-design.md "Read-only"). Revision 2: the two lookup-address
// helpers are removed with the lookups (BR1.2).
export * from '../u4/helpers.js';

import { rawRequest, organizerUrl } from '../u4/helpers.js';

// A raw GET to the host-only listener, with Host 127.0.0.1:<host port>
// unless `headers` gives one.
export function hostGet(app, path = '/organizer', headers = {}) {
  const port = new URL(app.hostUrl).port;
  return rawRequest(app.hostUrl, { path, headers: { host: `127.0.0.1:${port}`, ...headers } });
}

// A read as the page's own script sends it: Sec-Fetch-Site same-origin.
export function getJson(url, headers = {}) {
  return fetch(url, {
    redirect: 'manual',
    headers: { accept: 'application/json', 'sec-fetch-site': 'same-origin', ...headers }
  });
}

// S2 fetched as a browser (or the page's live update) reads it: an HTML
// GET marked same-origin. Answers { status, headers, text } (revision 2).
export async function organizerHtml(app, headers = {}) {
  const response = await fetch(organizerUrl(app), {
    redirect: 'manual',
    headers: { accept: 'text/html', 'sec-fetch-site': 'same-origin', ...headers }
  });
  return { status: response.status, headers: response.headers, text: await response.text() };
}

// Every guest id, in join order.
export const guestIds = (app) => app.store.all('SELECT guest_id FROM guest ORDER BY joined_at, rowid').map((row) => row.guest_id);

// The guest's live personal secret, or null.
export const liveSecretOf = (app, guestId) =>
  app.store.get("SELECT secret FROM link_secret WHERE kind = 'guest' AND subject_id = ?", guestId)?.secret ?? null;

// Wraps a store so `counts.run`, `counts.inTransaction`, `counts.get` and
// `counts.all` grow with each call (NFR7.2: WAL mode hides file-level
// changes; NFR6.2: reads are counted too).
export function countingStore(store) {
  const counts = { run: 0, inTransaction: 0, get: 0, all: 0 };
  return {
    ...store,
    counts,
    get(sql, ...params) {
      counts.get += 1;
      return store.get(sql, ...params);
    },
    all(sql, ...params) {
      counts.all += 1;
      return store.all(sql, ...params);
    },
    run(sql, ...params) {
      counts.run += 1;
      return store.run(sql, ...params);
    },
    inTransaction(fn) {
      counts.inTransaction += 1;
      return store.inTransaction(fn);
    }
  };
}
