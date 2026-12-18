// S2 Organizer page, U1 part: Your links and Start the draw (US1.2, WF2
// step 7, WF6). It receives no match or answer data (BR5.8, NFR1.2).
import { html, layout, copyLink, submitButton } from './render.js';

export function renderOrganizer({ event, organizerLink, eventLink, drawAction, message }) {
  const drawn = event.status === 'drawn';
  const body = html`<h1>${event.name} — Organizer</h1>
${message ? html`<div class="status-message status-error" role="alert" data-testid="draw-message"><span aria-hidden="true">⚠</span> ${message}</div>` : ''}
<section class="page-section" aria-labelledby="links-heading">
<h2 id="links-heading" tabindex="-1">Your links</h2>
${copyLink({ id: 'organizer-link', label: 'Organizer link — keep this private', value: organizerLink, testId: 'organizer-link' })}
${copyLink({ id: 'event-link', label: 'Event link — share with guests', value: eventLink, testId: 'event-link' })}
</section>
<section class="draw-bar" aria-label="Draw">
${drawn
    ? html`<p class="draw-status" data-testid="draw-status">The draw has started.</p>`
    : html`<form method="post" action="${drawAction}" data-testid="draw-form">
${submitButton({ text: 'Start the draw', submittingText: 'Starting…', testId: 'start-draw-button' })}
</form>`}
</section>`;
  return layout({ title: `${event.name} — Organizer`, eventName: event.name, body });
}
