// Server shell and start-up (WF1, logical-components.md): two listeners,
// routing, security headers, Host and cross-site checks, body limit and the
// error handler. Run with `node src/server.js`; settings come from SANTA_*
// environment variables (src/settings.js).
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { loadSettings, SettingsError } from './settings.js';
import { openStore } from './store.js';
import { createLog } from './log.js';
import { createSecureRandom } from './random.js';
import { computeMatches } from './logic/matches.js';
import { createAccessBlock, makeToken } from './blocks/access.js';
import { createEventBlock } from './blocks/event.js';
import { createGuestsBlock } from './blocks/guests.js';
import { createDrawBlock } from './blocks/draw.js';
import { createRoutes, createHostPage, matchRoute, notFound } from './pages/routes.js';
import { startupLines } from './logic/startup.js';
import { renderFault, TOO_LARGE_PAGE } from './pages/fault.js';
import { NOT_FOUND_JSON, INVALID_JSON } from './pages/organizer-saves.js';
import { renderRemoved } from './pages/removed.js';
import { createDemo, withDemoBanner } from './demo.js';
import { createScope } from './scope.js';
import { createCleanup } from './cleanup.js';
import { DEFAULT_MAX_EVENTS } from './settings.js';

const BODY_LIMIT_BYTES = 64 * 1024; // NFR9.2
const HEADERS_TIMEOUT_MS = 5000; // security-design.md: slow connections
const REQUEST_TIMEOUT_MS = 10000;
const KEEP_ALIVE_TIMEOUT_MS = 5000;
const MAX_CONNECTIONS = 50;

// NFR3.2: on every response, from both listeners.
const SECURITY_HEADERS = {
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff'
};

// Only these two files are served from disk, from an exact map; no request
// path is ever joined to a folder (security-design.md).
const PUBLIC_DIR = fileURLToPath(new URL('../public/', import.meta.url));
const STATIC_FILES = new Map([
  ['/site.css', { file: 'site.css', type: 'text/css; charset=utf-8' }],
  ['/site.js', { file: 'site.js', type: 'text/javascript; charset=utf-8' }]
]);

const TOO_LARGE = Symbol('too large');

// The raw path without the query string; never decoded or normalised, so
// "/../site.css" stays unknown.
function rawPath(url) {
  return String(url ?? '/').split('?')[0];
}

// BR2.5, NFR2.3; U2 NFR2.2: the leftover-backups page is treated the same.
// U5 BR2.2, NFR2.6: so is the hosting-computer page, which shows the
// organizer link.
const carriesSecret = (path) =>
  path.startsWith('/o/') || path.startsWith('/p/') || path.startsWith('/deleted/') || path === '/organizer';

const LEFTOVER_LIFETIME_MS = 24 * 60 * 60 * 1000; // U2 security-design.md

// Reads a body up to the limit as text; more stops the read (NFR9.2).
function readBody(req) {
  return new Promise((resolvePromise, reject) => {
    const declared = Number(req.headers['content-length']);
    if (declared > BODY_LIMIT_BYTES) {
      resolvePromise(TOO_LARGE);
      return;
    }
    const chunks = [];
    let size = 0;
    const onData = (chunk) => {
      size += chunk.length;
      if (size > BODY_LIMIT_BYTES) {
        req.off('data', onData);
        req.off('end', onEnd);
        resolvePromise(TOO_LARGE);
        return;
      }
      chunks.push(chunk);
    };
    const onEnd = () => resolvePromise(Buffer.concat(chunks).toString('utf8'));
    req.on('data', onData);
    req.on('end', onEnd);
    req.on('error', reject);
  });
}

async function readForm(req) {
  const text = await readBody(req);
  return text === TOO_LARGE ? TOO_LARGE : new URLSearchParams(text);
}

// U2 NFR2.4: application/json, parameters such as charset allowed.
const isJsonType = (value) => String(value ?? '').split(';')[0].trim().toLowerCase() === 'application/json';

// A plain object, or null for anything else (security-design.md).
function parseJsonObject(text) {
  try {
    const value = JSON.parse(text);
    return value !== null && typeof value === 'object' && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

// U2 security-design.md: one in-memory slot for the leftover backup names,
// replaced by the next delete and cleared on restart, when an event is
// created, or 24 hours after the delete. Tokens compare in constant time.
function createLeftoverSlot({ random, now }) {
  let slot = null;
  return {
    hold(fileNames) {
      slot = { token: makeToken(random), fileNames: [...fileNames], createdAt: Date.parse(now()) };
      return slot.token;
    },
    namesFor(token) {
      if (!slot) {
        return null;
      }
      if (Date.parse(now()) - slot.createdAt > LEFTOVER_LIFETIME_MS) {
        slot = null;
        return null;
      }
      const given = Buffer.from(String(token));
      const held = Buffer.from(slot.token);
      return given.length === held.length && timingSafeEqual(given, held) ? slot.fileNames : null;
    },
    clear() {
      slot = null;
    }
  };
}

export function createApp({ settings, store, random = createSecureRandom(), log, now = () => new Date().toISOString(), timers = globalThis }) {
  // Owner request 2026-12-24: several events. Every block reads the one
  // scope, which runScoped sets around each handler (src/scope.js).
  const scope = createScope();
  const access = createAccessBlock({ store, random, now, scope });
  const event = createEventBlock({ store, random, now, scope, maxEvents: settings.maxEvents ?? DEFAULT_MAX_EVENTS });
  const guests = createGuestsBlock({ store, random, now, event, access, scope });
  const draw = createDrawBlock({ store, random, now, event, guests, computeMatches, scope });
  const leftovers = createLeftoverSlot({ random, now });
  // Owner request 2026-12-24: the public demo, only with SANTA_DEMO=on.
  const demo = settings.demo ? createDemo({ store, scope, event, guests, draw, access }, timers) : null;
  const cleanup = createCleanup({ store, scope, event, guests, draw, access, now, timers, log, demoEventId: () => demo?.eventId() });
  const routes = createRoutes({ settings, store, event, guests, draw, access, log, leftovers, demo, now });

  // The event a route is about: from the secret under /o/ and /p/, the id
  // under /e/, none elsewhere. An unknown secret scopes to '' (no event), so
  // nothing outside its event is ever in reach.
  const eventIdFor = (route, params) => {
    if (route.pattern[0] === 'o' || route.pattern[0] === 'p') {
      return access.eventIdOf(params.secret) ?? '';
    }
    if (route.pattern[0] === 'e') {
      return params.eventId ?? '';
    }
    return null;
  };
  const runScoped = (route, params, context) => scope.run(eventIdFor(route, params), () => route.handle(context));
  const staticCache = new Map(); // served from memory after the first read

  const mainServer = http.createServer();
  const hostServer = http.createServer();
  const mainPort = () => mainServer.address()?.port ?? settings.port;
  // U5 BR2.2, BR2.3; Create an event links to this computer's main port
  // (owner, 2026-12-23).
  const hostPage = createHostPage({ settings, event, access, localUrl: () => `http://127.0.0.1:${mainPort()}` });
  const baseHost = new URL(settings.baseUrl).host;

  // ADR-004: the main listener answers only to the base address's host or
  // the host's own local address on the main port.
  const hostAllowed = (host) => {
    const value = String(host ?? '').toLowerCase();
    return value === baseHost || value === `127.0.0.1:${mainPort()}` || value === `localhost:${mainPort()}`;
  };

  // security-design.md: posts without a secret in the address are refused
  // when the browser marks them as coming from another site.
  const isCrossSite = (headers) => {
    const site = headers['sec-fetch-site'];
    if (site !== undefined && site !== 'same-origin' && site !== 'none') {
      return true;
    }
    const origin = headers.origin;
    if (origin === undefined || origin === 'null') {
      return false;
    }
    const allowed = [settings.baseUrl, `http://127.0.0.1:${mainPort()}`, `http://localhost:${mainPort()}`];
    return !allowed.includes(origin.toLowerCase());
  };

  // U2 NFR2.3: under /o/ the secret is the protection; a change is also
  // refused when the browser marks it as coming from another site. Origin is
  // not read: no-referrer pages send Origin: null.
  const isCrossSiteFetch = (headers) => {
    const site = headers['sec-fetch-site'];
    return site !== undefined && site !== 'same-origin' && site !== 'none';
  };

  // U2 NFR2.4, NFR2.5 (U3 NFR2.4, NFR2.5): reads the route's body under the
  // 64 KB limit and hands it to the handler with `context`; a JSON route
  // needs application/json and a JSON object.
  async function handleWithBody(req, route, context) {
    if (route.body === 'json') {
      if (!isJsonType(req.headers['content-type'])) {
        return INVALID_JSON;
      }
      const text = await readBody(req);
      if (text === TOO_LARGE) {
        return { ...INVALID_JSON, closeConnection: true };
      }
      const json = parseJsonObject(text);
      return json ? runScoped(route, context.params, { ...context, json }) : INVALID_JSON;
    }
    if (route.body === 'form') {
      const form = await readForm(req);
      if (form === TOO_LARGE) {
        return { status: 400, html: TOO_LARGE_PAGE, closeConnection: true };
      }
      return runScoped(route, context.params, { ...context, form });
    }
    return runScoped(route, context.params, context);
  }

  // U2 security-design.md, organizerRoute: secret guard first (before any
  // body is read), then the cross-site check for changes, then the body. A
  // refusal is the identical not-found answer, JSON for JSON routes. A GET,
  // such as S2, still opens from a link in another app (U5 revision 2,
  // security-design.md Pattern 1: `crossSiteGet` is removed with the lookups).
  async function organizerRoute(req, route, params) {
    const refuse = () => (route.json ? NOT_FOUND_JSON : notFound());
    if (access.resolve(params.secret)?.kind !== 'organizer') {
      return refuse(); // NFR2.1
    }
    if (req.method !== 'GET' && isCrossSiteFetch(req.headers)) {
      return refuse();
    }
    return handleWithBody(req, route, { params });
  }

  // U3 BR3.3: what a removed marker answers, by method, without reading the
  // body: S7b for a page, a redirect to it for a form, not-found for JSON.
  function removedAnswer(req, route, params) {
    if (route.json) {
      return NOT_FOUND_JSON;
    }
    if (req.method !== 'GET') {
      return { status: 303, location: `/p/${params.secret}` };
    }
    const current = scope.run(access.eventIdOf(params.secret) ?? '', () => event.getEvent());
    return current ? { status: 200, html: renderRemoved({ event: current }) } : notFound();
  }

  // U3 security-design.md Pattern 1, guestRoute: the twin of organizerRoute
  // for every /p/ route. The personal secret is resolved first (NFR2.1); a
  // removed marker never reaches a handler; then the Sec-Fetch-Site check
  // for changes (NFR2.3, Origin not read: no-referrer pages send null), then
  // the body. The handler gets the resolved guestId.
  async function guestRoute(req, route, params) {
    const refuse = () => (route.json ? NOT_FOUND_JSON : notFound());
    const resolved = access.resolve(params.secret);
    if (resolved?.kind !== 'guest' && resolved?.kind !== 'removed') {
      return refuse(); // unknown, empty or organizer: the identical answer
    }
    if (req.method !== 'GET' && isCrossSiteFetch(req.headers)) {
      return refuse(); // checked before the removed answer too (code review R1)
    }
    if (resolved.kind === 'removed') {
      return removedAnswer(req, route, params);
    }
    return handleWithBody(req, route, { params, guestId: resolved.guestId });
  }

  function send(res, path, response) {
    const headers = { ...SECURITY_HEADERS };
    if (response.html !== undefined) {
      headers['Content-Type'] = 'text/html; charset=utf-8';
      headers['Cache-Control'] = 'no-store';
    }
    if (response.json !== undefined) {
      headers['Content-Type'] = 'application/json; charset=utf-8';
      headers['Cache-Control'] = 'no-store';
    }
    if (response.location !== undefined) {
      headers.Location = response.location;
      headers['Cache-Control'] = 'no-store';
    }
    // BR2.5, NFR2.3: secret addresses and redirects to them.
    if (carriesSecret(path) || carriesSecret(response.location ?? '')) {
      headers['Referrer-Policy'] = 'no-referrer';
      headers['Cache-Control'] = 'no-store';
    }
    if (response.file !== undefined) {
      headers['Content-Type'] = response.type;
      headers['Cache-Control'] = 'max-age=300'; // performance-design.md
    }
    if (response.closeConnection) {
      headers.Connection = 'close';
    }
    res.writeHead(response.status, headers);
    const page = response.html !== undefined && demo ? withDemoBanner(response.html) : response.html;
    res.end(response.json !== undefined ? JSON.stringify(response.json) : (page ?? response.file ?? ''));
  }

  function staticFile(path) {
    const entry = STATIC_FILES.get(path);
    if (!staticCache.has(path)) {
      staticCache.set(path, readFileSync(resolve(PUBLIC_DIR, entry.file)));
    }
    return { status: 200, file: staticCache.get(path), type: entry.type };
  }

  async function respondMain(req, path) {
    if (!hostAllowed(req.headers.host)) {
      return notFound();
    }
    if (req.method === 'GET' && STATIC_FILES.has(path)) {
      return staticFile(path);
    }
    const found = matchRoute(routes, req.method, path);
    if (!found) {
      return notFound(); // WF7
    }
    if (found.route.organizer) {
      return organizerRoute(req, found.route, found.params);
    }
    if (found.route.guest) {
      return guestRoute(req, found.route, found.params); // U3: never the Origin-reading path
    }
    if (found.route.crossSiteCheck && isCrossSite(req.headers)) {
      return notFound();
    }
    let form = new URLSearchParams();
    if (req.method === 'POST') {
      form = await readForm(req);
      if (form === TOO_LARGE) {
        return { status: 400, html: TOO_LARGE_PAGE, closeConnection: true };
      }
    }
    return runScoped(found.route, found.params, { params: found.params, form });
  }

  function handleWith(respond) {
    return async (req, res) => {
      const requestId = randomBytes(4).toString('hex'); // observability-design.md
      const path = rawPath(req.url);
      try {
        send(res, path, await respond(req, path));
      } catch (error) {
        // WF8, BR5.7: the transaction has rolled back; log without personal
        // data and answer with the plain page.
        log.error({ requestId, method: req.method, path, error });
        if (!res.headersSent) {
          send(res, path, { status: 500, html: renderFault({ requestId }) });
        } else {
          res.destroy();
        }
      }
    };
  }

  // U5 BR2.1, entities.md RequestFacts: what the host check reads from a
  // request on the host-only listener. The port is the one actually bound
  // (R-06). Never stored or logged.
  const hostFacts = (req) => ({
    listener: 'host',
    remoteAddress: req.socket.remoteAddress,
    hostHeader: req.headers.host,
    headerNames: Object.keys(req.headers),
    boundPort: hostServer.address()?.port
  });

  // ADR-004; U5 BR2.4, security-design.md Pattern 3: the host-only listener
  // serves the style and script files (no data), GET /organizer to a request
  // made on the hosting computer, and the identical S7a to everything else.
  async function respondHost(req, path) {
    if (req.method === 'GET' && STATIC_FILES.has(path)) {
      return staticFile(path);
    }
    if (req.method === 'GET' && path === '/organizer' && access.isHostRequest(hostFacts(req))) {
      return hostPage();
    }
    return notFound();
  }

  mainServer.on('request', handleWith(respondMain));
  hostServer.on('request', handleWith(respondHost));

  for (const server of [mainServer, hostServer]) {
    server.headersTimeout = HEADERS_TIMEOUT_MS;
    server.requestTimeout = REQUEST_TIMEOUT_MS;
    server.keepAliveTimeout = KEEP_ALIVE_TIMEOUT_MS;
    server.maxConnections = MAX_CONNECTIONS;
  }

  const listen = (server, port, setting) =>
    new Promise((resolvePromise, reject) => {
      const onError = (error) => {
        error.setting = setting;
        reject(error);
      };
      server.once('error', onError);
      server.listen(port, settings.host, () => {
        server.off('error', onError);
        resolvePromise(`http://${settings.host}:${server.address().port}`);
      });
    });

  const close = (server) =>
    new Promise((resolvePromise) => {
      if (!server.listening) {
        resolvePromise();
        return;
      }
      server.close(() => resolvePromise());
      server.closeAllConnections();
    });

  return {
    mainServer,
    hostServer,
    async listen() {
      // U2 reliability-design.md "Retry at every start": compaction runs
      // before listening, whether or not an event exists. A failure is
      // logged and does not stop the start; the next start tries again.
      const compacted = store.compact();
      if (!compacted.ok) {
        log.notice('start-compact-failed', { step: compacted.step, error: compacted.error?.code ?? compacted.error?.constructor?.name });
      }
      demo?.start(); // seeded before the first visitor can arrive
      cleanup.start(); // owner request 2026-12-24: now and every hour
      const mainUrl = await listen(mainServer, settings.port, 'SANTA_PORT');
      const hostUrl = await listen(hostServer, settings.hostPort, 'SANTA_HOST_PORT');
      return { mainUrl, hostUrl };
    },
    async close() {
      demo?.stop();
      cleanup.stop();
      await Promise.all([close(mainServer), close(hostServer)]);
    },
    // U5 BR3.1, observability-design.md: for the start-up lines.
    organizerSecret: () => access.organizerSecret(),
    eventCount: () => event.countEvents()
  };
}

function fail(message) {
  process.stderr.write(`Secret Santa could not start: ${message}\n`);
  process.exitCode = 1;
}

// WF1: read settings, open the store, start answering. Every failure prints
// one plain line and exits with code 1 (NFR7.3, NFR7.4).
export async function main(env = process.env) {
  let settings;
  try {
    settings = loadSettings(env);
  } catch (error) {
    if (error instanceof SettingsError) {
      fail(error.message);
      return;
    }
    throw error;
  }
  let store;
  try {
    store = openStore(settings.dbPath);
  } catch (error) {
    fail(`the data file ${settings.dbPath} could not be opened (${error.code ?? error.constructor.name}). Check SANTA_DB_PATH.`);
    return;
  }
  const log = createLog(settings.logPath);
  // Q3: uncaught errors are logged the same way, then the process stops.
  const crash = (error) => {
    log.error({ error });
    process.exit(1);
  };
  process.on('uncaughtException', crash);
  process.on('unhandledRejection', crash);

  const app = createApp({ settings, store, log });
  let mainUrl;
  let hostUrl;
  try {
    ({ mainUrl, hostUrl } = await app.listen());
  } catch (error) {
    await app.close();
    store.close();
    const port = error.setting === 'SANTA_HOST_PORT' ? settings.hostPort : settings.port;
    fail(error.code === 'EADDRINUSE'
      ? `port ${port} is already in use (${error.setting}). Stop the other program or choose another port.`
      : `could not listen on ${settings.host}:${port} (${error.code ?? error.constructor.name}, ${error.setting}).`);
    return;
  }
  // NFR11.2: one line, no secrets.
  process.stdout.write(`Secret Santa is running at ${settings.baseUrl} (listening on ${settings.host}:${settings.port}, data ${settings.dbPath})\n`);
  // U5 BR3.1, ADR-004, NFR11.2: then the organizer link and the hosting-
  // computer address on the bound host port, or where to create an event.
  // Standard output only, never the error log (NFR11.1); printed once per
  // start (Q3 = A). A failed read is logged without detail and the app keeps
  // running: the host page is the other way back (NFR7.1).
  try {
    const lines = startupLines({ baseUrl: settings.baseUrl, mainPort: new URL(mainUrl).port, hostPort: new URL(hostUrl).port, organizerSecret: app.organizerSecret(), eventCount: app.eventCount(), maxEvents: settings.maxEvents });
    process.stdout.write(lines.map((line) => `${line}\n`).join(''));
  } catch (error) {
    log.error({ error });
  }
}

const invokedPath = process.argv[1] ? resolve(process.argv[1]) : '';
const thisPath = fileURLToPath(import.meta.url);
const sameFile = process.platform === 'win32' ? invokedPath.toLowerCase() === thisPath.toLowerCase() : invokedPath === thisPath;
if (sameFile) {
  main();
}
