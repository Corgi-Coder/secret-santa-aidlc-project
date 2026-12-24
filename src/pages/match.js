// S6 My match, after the draw (US5.1, BR4.4). Receives only this giver's
// match.
//
// Owner request 2026-12-23: the match comes wrapped. The gift is sent
// hidden; site.js shows it and hides the match until the guest unwraps it,
// so with scripts off the match shows as before. The jingle is off unless
// the guest ticks it.
import { html, layout } from './render.js';

const giftBox = html`<div class="unwrap" data-testid="unwrap" hidden>
<p class="unwrap-title">A gift for you!</p>
<button type="button" class="gift-box" data-testid="unwrap-button"><span class="gift-box-art" aria-hidden="true"><span class="gift-box-lid"></span><span class="gift-box-base"></span></span><span class="gift-box-label">Unwrap to see who you're buying for</span></button>
<div class="jingle-choice">
<input type="checkbox" id="jingle-toggle" data-testid="jingle-toggle">
<label for="jingle-toggle">Play a jingle when I unwrap</label>
</div>
</div>`;

export function renderMatch({ event, match }) {
  const body = html`${giftBox}
<div class="match-reveal" data-testid="match-reveal">
<h1 tabindex="-1">You are buying for: ${match.recipientName}</h1>
${match.giftExpectations ? html`<p class="gift-expectations">Gift expectations: ${match.giftExpectations}</p>` : ''}
<h2>${match.recipientName}'s answers</h2>
<dl class="match-answers" data-testid="match-answers">
${match.answers.map((answer) => html`<dt>${answer.question}</dt><dd class="typed-text">${answer.text}</dd>`)}
</dl>
<p class="keep-secret"><strong>Keep it secret!</strong></p>
</div>`;
  return layout({ title: 'Your match', eventName: event.name, eventDate: event.eventDate, body });
}
