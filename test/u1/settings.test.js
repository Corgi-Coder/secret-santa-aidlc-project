// Settings from environment variables (BR2.4, NFR7.3, infrastructure-specification.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { loadSettings, loadStorageSettings, SettingsError } from '../../src/settings.js';

const CWD = resolve('/santa-app');
const BASE = { SANTA_BASE_URL: 'https://mypc.tail1234.ts.net' };

test('defaults apply when only the base address is set', () => {
  assert.deepEqual(loadSettings(BASE, CWD), {
    baseUrl: 'https://mypc.tail1234.ts.net',
    host: '127.0.0.1',
    port: 8080,
    hostPort: 8081,
    demo: false, // owner request 2026-12-24: SANTA_DEMO defaults to off
    maxEvents: 50, // owner request 2026-12-24: SANTA_MAX_EVENTS defaults to 50
    dbPath: resolve(CWD, 'data/santa.db'),
    logPath: resolve(CWD, 'data/errors.log'),
    backupDir: resolve(CWD, 'data/backups')
  });
});

test('every setting can be given', () => {
  const settings = loadSettings(
    {
      SANTA_BASE_URL: 'http://127.0.0.1:9000',
      SANTA_HOST: '127.0.0.1',
      SANTA_PORT: '9000',
      SANTA_HOST_PORT: '9001',
      SANTA_DB_PATH: 'data/check.db',
      SANTA_LOG_PATH: 'logs/e.log',
      SANTA_BACKUP_DIR: 'copies'
    },
    CWD
  );
  assert.equal(settings.baseUrl, 'http://127.0.0.1:9000');
  assert.equal(settings.port, 9000);
  assert.equal(settings.hostPort, 9001);
  assert.equal(settings.dbPath, resolve(CWD, 'data/check.db'));
  assert.equal(settings.logPath, resolve(CWD, 'logs/e.log'));
  assert.equal(settings.backupDir, resolve(CWD, 'copies'));
});

test('a missing base address refuses to start, naming the setting (BR2.4)', () => {
  assert.throws(() => loadSettings({}, CWD), (error) => {
    assert.ok(error instanceof SettingsError);
    assert.match(error.message, /SANTA_BASE_URL/);
    return true;
  });
  assert.throws(() => loadSettings({ SANTA_BASE_URL: '  ' }, CWD), /SANTA_BASE_URL/);
});

test('the base address must be absolute http or https with no path beyond "/" (BR2.4)', () => {
  for (const bad of [
    'mypc.tail1234.ts.net',
    'ftp://mypc.example',
    'https://mypc.example/app',
    'https://mypc.example/?x=1',
    'https://mypc.example/#top',
    'https://user:pw@mypc.example'
  ]) {
    assert.throws(() => loadSettings({ SANTA_BASE_URL: bad }, CWD), /SANTA_BASE_URL/, `accepted ${bad}`);
  }
});

test('a trailing "/" is removed from the base address (BR2.4)', () => {
  assert.equal(loadSettings({ SANTA_BASE_URL: 'https://MyPC.tail1234.ts.net/' }, CWD).baseUrl, 'https://mypc.tail1234.ts.net');
  assert.equal(loadSettings({ SANTA_BASE_URL: 'http://127.0.0.1:8080/' }, CWD).baseUrl, 'http://127.0.0.1:8080');
});

test('a listening address other than 127.0.0.1 is refused (infrastructure-specification.md)', () => {
  assert.throws(() => loadSettings({ ...BASE, SANTA_HOST: '0.0.0.0' }, CWD), /SANTA_HOST/);
});

test('ports must be whole numbers from 1 to 65535', () => {
  for (const bad of ['abc', '0', '65536', '80.5', '-1']) {
    assert.throws(() => loadSettings({ ...BASE, SANTA_PORT: bad }, CWD), /SANTA_PORT/, `accepted ${bad}`);
    assert.throws(() => loadSettings({ ...BASE, SANTA_HOST_PORT: bad }, CWD), /SANTA_HOST_PORT/, `accepted ${bad}`);
  }
});

test('equal main and host-only ports are refused (ADR-004)', () => {
  assert.throws(
    () => loadSettings({ ...BASE, SANTA_PORT: '9000', SANTA_HOST_PORT: '9000' }, CWD),
    /SANTA_HOST_PORT/
  );
});

test('the storage settings need no base address (backup command)', () => {
  assert.deepEqual(loadStorageSettings({ SANTA_DB_PATH: 'x.db' }, CWD), {
    dbPath: resolve(CWD, 'x.db'),
    logPath: resolve(CWD, 'data/errors.log'),
    backupDir: resolve(CWD, 'data/backups')
  });
});
