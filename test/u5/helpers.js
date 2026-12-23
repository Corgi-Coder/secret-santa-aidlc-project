// Shared test helpers for U5 (NFR12.1). Re-exports U4's helpers and adds
// host-port requests, the two lookup addresses, a browser-like JSON read,
// guest ids and live secrets from the store, and a store that counts writes
// (reliability-design.md "Read-only").
export * from '../u4/helpers.js';

import { rawRequest, organizerUrl } from '../u4/helpers.js';

// A raw GET to the host-only listener, with Host 127.0.0.1:<host port>
// unless `headers` gives one.
export function hostGet(app, path = '/organizer', headers = {}) {
  const port = new URL(app.hostUrl).port;
  return rawRequest(app.hostUrl, { path, headers: { host: `127.0.0.1:${port}`, ...headers } });
}

// BR1.2: GET /o/{organizerSecret}/guests/{guestId}/link.
export const lookupUrl = (app, guestId) => `${organizerUrl(app)}/guests/${guestId}/link`;

// BR1.4: GET /o/{organizerSecret}/link?guest={guestId}.
export const linkPageUrl = (app, guestId) => `${organizerUrl(app)}/link?guest=${encodeURIComponent(guestId)}`;

// A read as the page's own script sends it: Sec-Fetch-Site same-origin.
export function getJson(url, headers = {}) {
  return fetch(url, {
    redirect: 'manual',
    headers: { accept: 'application/json', 'sec-fetch-site': 'same-origin', ...headers }
  });
}

// Every guest id, in join order.
export const guestIds = (app) => app.store.all('SELECT guest_id FROM guest ORDER BY joined_at, rowid').map((row) => row.guest_id);

// The guest's live personal secret, or null.
export const liveSecretOf = (app, guestId) =>
  app.store.get("SELECT secret FROM link_secret WHERE kind = 'guest' AND subject_id = ?", guestId)?.secret ?? null;

// Wraps a store so `counts.run` and `counts.inTransaction` grow with each
// call (NFR7.2: WAL mode hides file-level changes).
export function countingStore(store) {
  const counts = { run: 0, inTransaction: 0 };
  return {
    ...store,
    counts,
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
