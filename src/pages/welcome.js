// S4 You're in (US2.4, WF4 step 6, BR5.4).
import { html, layout, copyLink, codeNameLine } from './render.js';

// Owner request 2026-12-23: `codeName` adds the guest's Santa code name.
export function renderWelcome({ event, guestName, personalLink, entryPath, codeName }) {
  const body = html`<h1>You're in, ${guestName}!</h1>
${codeNameLine(codeName)}
${copyLink({ id: 'personal-link', label: 'Your personal link — save it now', value: personalLink, testId: 'personal-link', buttonText: 'Copy link' })}
<p>Use it to change your answers before the draw and to see who you're buying for after it. Bookmark this page or paste the link somewhere safe. If you lose it, the organizer can send it again — and could then see who you're buying for.</p>
<p class="form-actions"><a class="button-primary" href="${entryPath}" data-testid="go-to-entry-link">Go to my entry</a></p>`;
  return layout({ title: "You're in", eventName: event.name, eventDate: event.eventDate, body });
}
