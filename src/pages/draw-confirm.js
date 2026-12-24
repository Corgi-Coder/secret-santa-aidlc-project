// Start the draw? without scripts (U4 BR2.3, W3), built like U2's
// delete-event.js confirmation page. It gets only the event name and the two
// counts, the same inputs as the S2 dialog, so it can show no name (NFR1.2).
import { html, layout, submitButton } from './render.js';
import { drawConfirmText, missingAnswersText } from '../logic/draw-rules.js';

export function renderDrawConfirm({ eventName, count, missingCount, organizerPath }) {
  const missing = missingAnswersText(missingCount); // BR2.2
  const body = html`<h1>Start the draw?</h1>
<p data-testid="draw-confirm-text">${drawConfirmText(count)}</p>
${missing ? html`<p class="draw-missing-answers" data-testid="draw-confirm-missing">${missing}</p>` : ''}
<form method="post" action="${organizerPath}/draw" data-testid="draw-confirm-form">
<div class="dialog-actions">
<a class="button-secondary" href="${organizerPath}" data-testid="draw-confirm-cancel">Cancel</a>
${submitButton({ text: 'Start the draw', submittingText: 'Starting…', testId: 'draw-confirm-button' })}
</div>
</form>`;
  return layout({ title: 'Start the draw?', eventName, body });
}
