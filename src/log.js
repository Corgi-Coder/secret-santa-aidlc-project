// Error log: one tab-separated line per error, with no personal data or
// secrets (BR5.7, NFR11.1, observability-design.md).
import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

// U2 observability-design.md: the /deleted/{token} address is redacted too.
const SECRET_SEGMENTS = new Set(['o', 'p', 'e', 'deleted']);

// BR2.5: the segment after o, p, e or deleted (a secret, the event id or a
// leftover-page token) becomes ***;
// the query string, which could hold typed text, is dropped.
export function redactPath(path) {
  const [pathOnly] = String(path).split('?');
  const parts = pathOnly.split('/');
  if (parts.length > 2 && SECRET_SEGMENTS.has(parts[1])) {
    parts[2] = '***';
  }
  return parts.join('/');
}

// Only the stack's "at ..." code locations; never the message text, which
// could quote typed values.
function stackLocations(error) {
  const stack = typeof error?.stack === 'string' ? error.stack : '';
  return stack
    .split('\n')
    .filter((line) => /^\s+at /.test(line))
    .map((line) => line.trim())
    .join(' | ');
}

function errorClass(error) {
  return error?.constructor?.name ?? typeof error;
}

export function formatLogLine({ time, requestId = '-', method = '-', path = '-', error }) {
  return [time, requestId, method, path === '-' ? '-' : redactPath(path), 'failed', errorClass(error), stackLocations(error)]
    .map((field) => String(field).replace(/[\t\r\n]/g, ' '))
    .join('\t');
}

// U2 observability-design.md: `time name key=value ...` for the delete's
// compaction and backup-removal problems (NFR11.1, NFR11.2). Values are
// fixed codes and backup file names, never typed text; spaces become "_".
export function formatNoticeLine({ time, name, fields = {} }) {
  const pairs = Object.entries(fields).map(([key, value]) => `${key}=${String(value).replace(/\s/g, '_')}`);
  return [time, name, ...pairs].join(' ');
}

export function createLog(logPath, { stderr = process.stderr, now = () => new Date().toISOString() } = {}) {
  const write = (line) => {
    try {
      mkdirSync(dirname(logPath), { recursive: true });
      appendFileSync(logPath, line);
    } catch {
      // A logging failure never stops a response: the same redacted line
      // goes to the terminal instead.
      stderr.write(line);
    }
  };
  return {
    error(entry) {
      write(`${formatLogLine({ ...entry, time: now() })}\n`);
    },
    notice(name, fields) {
      write(`${formatNoticeLine({ time: now(), name, fields })}\n`);
    }
  };
}
