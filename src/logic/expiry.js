// Owner request 2026-12-24: when an event is cleaned up. Pure: it reads only
// the events and the time it is given.
//
// With a party date: 30 days after that date. Without one: 30 days after
// the draw, or 90 days after creation if the draw never ran. In demo mode
// the sample event is never cleaned up here (it resets itself every hour)
// and every other event goes one day after it was created.
export const EXPIRY = { afterDateDays: 30, afterDrawDays: 30, openDays: 90, demoVisitorDays: 1 };

const DAY_MS = 24 * 60 * 60 * 1000;

function expiresAt(event, demoEventId) {
  if (demoEventId !== undefined) {
    return Date.parse(event.createdAt) + EXPIRY.demoVisitorDays * DAY_MS;
  }
  if (event.eventDate) {
    return Date.parse(`${event.eventDate}T00:00:00.000Z`) + EXPIRY.afterDateDays * DAY_MS;
  }
  if (event.drawnAt) {
    return Date.parse(event.drawnAt) + EXPIRY.afterDrawDays * DAY_MS;
  }
  return Date.parse(event.createdAt) + EXPIRY.openDays * DAY_MS;
}

// events: [{ eventId, eventDate, createdAt, drawnAt }]; answers the ids due
// for removal at `now` (an ISO time), in the order given.
export function expiredEventIds(events, now, { demoEventId } = {}) {
  const at = Date.parse(now);
  return events
    .filter((event) => event.eventId !== demoEventId && at >= expiresAt(event, demoEventId))
    .map((event) => event.eventId);
}
