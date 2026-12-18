// Server shell and start-up (WF1, logical-components.md): two listeners,
// routing, security headers, Host and cross-site checks, body limit and the
// error handler. Run with `node src/server.js`; settings come from SANTA_*
// environment variables (src/settings.js).
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { loadSettings, SettingsError } from './settings.js';
import { openStore } from './store.js';
import { createLog } from './log.js';
import { createSecureRandom } from './random.js';
import { computeMatches } from './logic/matches.js';
import { createAccessBlock } from './blocks/access.js';
import { createEventBlock } from './blocks/event.js';
import { createGuestsBlock } from './blocks/guests.js';
import { createDrawBlock } from './blocks/draw.js';
import { createRoutes, matchRoute, notFound } from './pages/routes.js';
import { renderFault, TOO_LARGE_PAGE } from './pages/fault.js';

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

const carriesSecret = (path) => path.startsWith('/o/') || path.startsWith('/p/');

// Reads a form body up to the limit; more stops the read (NFR9.2).
function readForm(req) {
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
    const onEnd = () => resolvePromise(new URLSearchParams(Buffer.concat(chunks).toString('utf8')));
    req.on('data', onData);
    req.on('end', onEnd);
    req.on('error', reject);
  });
}

export function createApp({ settings, store, random = createSecureRandom(), log, now = () => new Date().toISOString() }) {
  const access = createAccessBlock({ store, random, now });
  const event = createEventBlock({ store, random, now });
  const guests = createGuestsBlock({ store, random, now, event, access });
  const draw = createDrawBlock({ store, random, now, event, guests, computeMatches });
  const routes = createRoutes({ settings, store, event, guests, draw, access });
  const staticCache = new Map(); // served from memory after the first read

  const mainServer = http.createServer();
  const hostServer = http.createServer();
  const mainPort = () => mainServer.address()?.port ?? settings.port;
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

  function send(res, path, response) {
    const headers = { ...SECURITY_HEADERS };
    if (response.html !== undefined) {
      headers['Content-Type'] = 'text/html; charset=utf-8';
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
    res.end(response.html ?? response.file ?? '');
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
    return found.route.handle({ params: found.params, form });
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

  mainServer.on('request', handleWith(respondMain));
  // ADR-004: the host-only listener serves nothing in U1 (U5 adds /organizer
  // behind isHostRequest); every address answers S7a.
  hostServer.on('request', handleWith(async () => notFound()));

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
      const mainUrl = await listen(mainServer, settings.port, 'SANTA_PORT');
      const hostUrl = await listen(hostServer, settings.hostPort, 'SANTA_HOST_PORT');
      return { mainUrl, hostUrl };
    },
    async close() {
      await Promise.all([close(mainServer), close(hostServer)]);
    }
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
  try {
    await app.listen();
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
}

const invokedPath = process.argv[1] ? resolve(process.argv[1]) : '';
const thisPath = fileURLToPath(import.meta.url);
const sameFile = process.platform === 'win32' ? invokedPath.toLowerCase() === thisPath.toLowerCase() : invokedPath === thisPath;
if (sameFile) {
  main();
}
