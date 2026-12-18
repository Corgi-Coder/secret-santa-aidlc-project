// Read-only entry before the draw (BR5.5, Q4). U3 replaces it with S5.
import { html, layout } from './render.js';
import { NO_ANSWER } from '../blocks/draw.js';

export function renderEntry({ event, guest, answers }) {
  const body = html`<h1>Your entry — ${event.name}</h1>
<p class="status-message status-info">The draw hasn't started yet.</p>
<dl class="entry-details" data-testid="entry-details">
<dt>Your name</dt><dd class="typed-text">${guest.name}</dd>
<dt>Your email</dt><dd class="typed-text">${guest.email}</dd>
${answers.map((answer) => html`<dt>${answer.question}</dt><dd class="typed-text">${answer.text.trim() === '' ? NO_ANSWER : answer.text}</dd>`)}
</dl>`;
  return layout({ title: 'Your entry', eventName: event.name, body });
}
