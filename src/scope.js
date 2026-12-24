// The event a request is about (owner request 2026-12-24: several events).
// The building blocks read `scope.eventId` in every query, so each request
// sees only its own event's rows. The server sets it with `run` around a
// handler, which is synchronous, so no other request can change it
// meanwhile. `null` means no event is chosen: the create page, the cleanup
// list and block tests with a single event, where every row is in reach.
export function createScope() {
  const scope = {
    eventId: null,
    run(eventId, fn) {
      const before = scope.eventId;
      scope.eventId = eventId;
      try {
        const result = fn();
        if (result && typeof result.then === 'function') {
          throw new TypeError('scope.run fn must be synchronous, but it returned a promise');
        }
        return result;
      } finally {
        scope.eventId = before;
      }
    }
  };
  return scope;
}
