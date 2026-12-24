// The event page once the draw has started: no form (WF3 step 2, BR1.5).
import { html, layout } from './render.js';
import { JOIN_CLOSED_MESSAGE } from '../blocks/guests.js';

export function renderJoinClosed({ event }) {
  const body = html`<h1>${event.name}</h1>
<p class="status-message status-info" data-testid="join-closed">${JOIN_CLOSED_MESSAGE}</p>`;
  return layout({ title: event.name, eventName: event.name, eventDate: event.eventDate, body });
}
