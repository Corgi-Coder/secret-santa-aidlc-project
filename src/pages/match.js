// S6 My match, after the draw (US5.1, BR4.4). Receives only this giver's
// match.
import { html, layout } from './render.js';

export function renderMatch({ event, match }) {
  const body = html`<h1>You are buying for: ${match.recipientName}</h1>
${match.giftExpectations ? html`<p class="gift-expectations">Gift expectations: ${match.giftExpectations}</p>` : ''}
<h2>${match.recipientName}'s answers</h2>
<dl class="match-answers" data-testid="match-answers">
${match.answers.map((answer) => html`<dt>${answer.question}</dt><dd class="typed-text">${answer.text}</dd>`)}
</dl>
<p class="keep-secret"><strong>Keep it secret!</strong></p>`;
  return layout({ title: 'Your match', eventName: event.name, body });
}
