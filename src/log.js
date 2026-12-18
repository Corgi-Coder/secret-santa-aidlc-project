// Error log: one tab-separated line per error, with no personal data or
// secrets (BR5.7, NFR11.1, observability-design.md).
import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const SECRET_SEGMENTS = new Set(['o', 'p', 'e']);

// BR2.5: the segment after o, p or e (a secret or the event id) becomes ***;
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

export function createLog(logPath, { stderr = process.stderr, now = () => new Date().toISOString() } = {}) {
  return {
    error(entry) {
      const line = `${formatLogLine({ ...entry, time: now() })}\n`;
      try {
        mkdirSync(dirname(logPath), { recursive: true });
        appendFileSync(logPath, line);
      } catch {
        // A logging failure never stops a response: the same redacted line
        // goes to the terminal instead.
        stderr.write(line);
      }
    }
  };
}
