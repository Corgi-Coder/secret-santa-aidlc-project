// Settings from environment variables, shared by the server and the backup
// command (NFR7.3, reliability-design.md, infrastructure-specification.md).
// Pure: reads only the `env` object it is given.
import { resolve } from 'node:path';

export class SettingsError extends Error {
  constructor(message) {
    super(message);
    this.name = 'SettingsError';
  }
}

export const DEFAULT_MAX_EVENTS = 50; // owner request 2026-12-24

const DEFAULTS = {
  host: '127.0.0.1',
  port: '8080',
  hostPort: '8081',
  dbPath: 'data/santa.db',
  logPath: 'data/errors.log',
  backupDir: 'data/backups'
};

function read(env, name, fallback) {
  const value = typeof env[name] === 'string' ? env[name].trim() : '';
  return value === '' ? fallback : value;
}

// BR2.4: absolute http/https with a host and no path beyond "/"; trailing
// "/" removed.
function parseBaseUrl(raw) {
  const advice = 'set it to the public address guests use, for example https://mypc.tail1234.ts.net';
  if (raw === undefined) {
    throw new SettingsError(`SANTA_BASE_URL is missing: ${advice}.`);
  }
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new SettingsError(`SANTA_BASE_URL is not an absolute address: ${advice}.`);
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new SettingsError(`SANTA_BASE_URL must start with http:// or https://: ${advice}.`);
  }
  if (url.hostname === '' || url.username !== '' || url.password !== '') {
    throw new SettingsError(`SANTA_BASE_URL must name a host and nothing else before it: ${advice}.`);
  }
  if (url.pathname !== '/' || url.search !== '' || url.hash !== '' || raw.endsWith('?') || raw.endsWith('#')) {
    throw new SettingsError(`SANTA_BASE_URL must have no path, query or fragment: ${advice}.`);
  }
  return url.origin;
}

function parsePort(name, raw) {
  if (!/^\d+$/.test(raw) || Number(raw) < 1 || Number(raw) > 65535) {
    throw new SettingsError(`${name} must be a whole number from 1 to 65535 (got "${raw}").`);
  }
  return Number(raw);
}

// The paths alone, for the backup command, which needs no base address.
export function loadStorageSettings(env, cwd = process.cwd()) {
  return {
    dbPath: resolve(cwd, read(env, 'SANTA_DB_PATH', DEFAULTS.dbPath)),
    logPath: resolve(cwd, read(env, 'SANTA_LOG_PATH', DEFAULTS.logPath)),
    backupDir: resolve(cwd, read(env, 'SANTA_BACKUP_DIR', DEFAULTS.backupDir))
  };
}

// Checked in the order of reliability-design.md; the first problem is thrown
// as a SettingsError naming the setting.
export function loadSettings(env, cwd = process.cwd()) {
  const baseUrl = parseBaseUrl(read(env, 'SANTA_BASE_URL', undefined));
  const host = read(env, 'SANTA_HOST', DEFAULTS.host);
  if (host !== DEFAULTS.host) {
    // Tailscale Funnel forwards to 127.0.0.1; any other address would expose
    // the app on the local network (infrastructure-specification.md).
    throw new SettingsError(`SANTA_HOST must be 127.0.0.1 while Tailscale Funnel is the guest route (got "${host}").`);
  }
  const port = parsePort('SANTA_PORT', read(env, 'SANTA_PORT', DEFAULTS.port));
  const storage = loadStorageSettings(env, cwd);
  const hostPort = parsePort('SANTA_HOST_PORT', read(env, 'SANTA_HOST_PORT', DEFAULTS.hostPort));
  if (hostPort === port) {
    throw new SettingsError(`SANTA_HOST_PORT must differ from SANTA_PORT (both are ${port}).`); // ADR-004
  }
  // Owner request 2026-12-24: the public demo (src/demo.js).
  const demoSetting = read(env, 'SANTA_DEMO', 'off');
  if (demoSetting !== 'on' && demoSetting !== 'off') {
    throw new SettingsError(`SANTA_DEMO must be "on" or "off" (got "${demoSetting}").`);
  }
  // Owner request 2026-12-24: how many events may exist at once.
  const rawMax = read(env, 'SANTA_MAX_EVENTS', String(DEFAULT_MAX_EVENTS));
  if (!/^\d+$/.test(rawMax) || Number(rawMax) < 1 || Number(rawMax) > 1000) {
    throw new SettingsError(`SANTA_MAX_EVENTS must be a whole number from 1 to 1000 (got "${rawMax}").`);
  }
  return { baseUrl, host, port, hostPort, demo: demoSetting === 'on', maxEvents: Number(rawMax), ...storage };
}
