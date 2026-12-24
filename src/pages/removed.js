// S7b This entry was removed (US3.2, AC3.2.3, BR3.3): what a removed
// personal link shows. It carries the event name and id only (NFR1.2).
import { html, layout } from './render.js';

export function renderRemoved({ event }) {
  const body = html`<h1>This entry was removed.</h1>
<p>You withdrew from this event. <a href="/e/${event.eventId}" data-testid="removed-event-link">Go to the event page</a></p>`;
  return layout({ title: 'Entry removed', eventName: event.name, eventDate: event.eventDate, body });
}
