// Start-up lines (U5 BR3.1, ADR-004, NFR11.2; observability-design.md).
// Pure: answers the lines main() prints to the terminal after the running
// line. They go to standard output only, never to the error log (NFR11.1).

// With an event: the organizer link and the hosting-computer address on the
// bound host port. With none: where to create one (Q3 = A: printed at every
// start, never again later).
// The create address is this computer's main port, so it works with Funnel
// off (owner, 2026-12-23).
// Owner request 2026-12-24: with several events, one line with the count
// and the hosting-computer page, which lists every organizer link.
export function startupLines({ baseUrl, mainPort, hostPort, organizerSecret, eventCount, maxEvents }) {
  if (eventCount > 1) {
    return [`${eventCount} of ${maxEvents} events are set up. Their organizer links are on http://127.0.0.1:${hostPort}/organizer (this computer only).`];
  }
  if (organizerSecret) {
    return [
      `Organizer link (keep this private): ${baseUrl}/o/${organizerSecret}`,
      `On this computer you can also open http://127.0.0.1:${hostPort}/organizer`
    ];
  }
  return [`No event is set up yet. Create one at http://127.0.0.1:${mainPort}/`];
}
