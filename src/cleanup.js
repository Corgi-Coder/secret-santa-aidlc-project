// Owner request 2026-12-24: old events are removed once an hour, by the
// rules in src/logic/expiry.js, so the event cap frees up by itself. Each
// event goes in its own transaction, in the same order as a delete from the
// organizer page; a compaction follows when anything went (NFR8.1).
import { expiredEventIds } from './logic/expiry.js';

export const CLEANUP_EVERY_MS = 60 * 60 * 1000;

// The rows of the scope's event, in foreign-key order. Call inside a
// transaction with the scope set to that event.
export function removeEventRows({ event, guests, draw, access }) {
  draw.clearAll(); // matches,
  guests.clearAll(); // answers, then guests,
  access.clearAll(); // link secrets and removed markers,
  return event.deleteEvent(); // questions, then the event.
}

export function createCleanup({ store, scope, event, guests, draw, access, now, timers, log, demoEventId = () => undefined }) {
  let interval = null;
  const runOnce = () => {
    try {
      const sample = demoEventId();
      const ids = expiredEventIds(event.listEvents(), now(), sample === undefined ? {} : { demoEventId: sample });
      for (const eventId of ids) {
        scope.run(eventId, () => store.inTransaction(() => removeEventRows({ event, guests, draw, access })));
      }
      if (ids.length > 0) {
        log.notice('cleanup-removed-events', { count: ids.length });
        const compacted = store.compact();
        if (!compacted.ok) {
          log.notice('cleanup-compact-failed', { step: compacted.step, error: compacted.error?.code ?? compacted.error?.constructor?.name });
        }
      }
      return ids.length;
    } catch (error) {
      log.error({ error }); // the next hour tries again
      return 0;
    }
  };
  return {
    runOnce,
    start() {
      runOnce();
      interval = timers.setInterval(runOnce, CLEANUP_EVERY_MS);
      interval.unref?.();
    },
    stop() {
      if (interval) {
        timers.clearInterval(interval);
        interval = null;
      }
    }
  };
}
