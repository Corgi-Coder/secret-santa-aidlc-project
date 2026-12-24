// The hosting-computer page, GET /organizer on the host-only listener
// (US6.2; BR2.2, BR2.3, Q1 = A, Q2 = A). A short page: the notice and the
// organizer link behind a native disclosure, which works without scripts
// (NFR4.1). Nothing on it changes data; every change is made on S2 through
// the organizer link (BR2.2).
import { html, layout, copyLink } from './render.js';

// BR2.2: an event exists.
export function renderHostOrganizer({ event, organizerLink }) {
  const body = html`<h1>${event.name}</h1>
<p class="status-message" data-testid="host-notice">Opened on the hosting computer.</p>
<details class="host-organizer-link" data-testid="show-organizer-link">
<summary data-testid="show-organizer-link-summary">Show organizer link</summary>
${copyLink({ id: 'organizer-link', label: 'Organizer link — keep this private', value: organizerLink, testId: 'organizer-link' })}
<p><a href="${organizerLink}" data-testid="open-organizer-page">Open the organizer page</a></p>
</details>`;
  return layout({ title: `${event.name} — Organizer`, eventName: event.name, eventDate: event.eventDate, body });
}

// Owner request 2026-12-24: several events. Each with its party date (if
// any) and its organizer link behind its own disclosure; the count against
// the cap first. events: [{ name, eventDate, organizerLink }].
const longDate = (text) =>
  new Date(`${text}T00:00:00.000Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export function renderHostEvents({ events, maxEvents, createUrl }) {
  const body = html`<h1>Your events</h1>
<p class="status-message" data-testid="host-notice">Opened on the hosting computer.</p>
<p data-testid="host-event-count">${events.length} of ${maxEvents} events in use.</p>
<ul class="host-event-list" data-testid="host-event-list">
${events.map((item, index) => html`<li class="page-section" data-testid="host-event">
<h2>${item.name}</h2>
${item.eventDate ? html`<p data-testid="host-event-date">Party date: ${longDate(item.eventDate)}</p>` : ''}
<details class="host-organizer-link">
<summary>Show organizer link</summary>
${copyLink({ id: `organizer-link-${index + 1}`, label: 'Organizer link — keep this private', value: item.organizerLink, testId: `organizer-link-${index + 1}` })}
<p><a href="${item.organizerLink}">Open the organizer page</a></p>
</details>
</li>`)}
</ul>
<p><a href="${createUrl}/" data-testid="create-event-link">Create another event</a></p>`;
  return layout({ title: 'Your events — Organizer', body });
}

// BR2.3 (new wording): no event yet; the start page creates one.
export function renderHostNoEvent({ createUrl }) {
  const body = html`<h1 data-testid="host-no-event">No event has been set up yet.</h1>
<p><a href="${createUrl}/" data-testid="create-event-link">Create an event</a></p>`;
  return layout({ title: 'No event yet', body });
}
