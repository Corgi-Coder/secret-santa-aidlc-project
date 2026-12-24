// The withdraw confirmation page for browsers without scripts (US3.2,
// BR3.1): the C-04 text as a page, a Withdraw button and a Cancel link back
// to S5. It carries the event name only, no guest data (NFR1.2).
import { html, layout } from './render.js';
import { WITHDRAW_TEXT, withdrawTitle } from './entry-edit.js';

export function renderWithdrawConfirm({ event, entryPath }) {
  const title = withdrawTitle(event.name);
  const body = html`<h1>${title}</h1>
<p data-testid="withdraw-text">${WITHDRAW_TEXT}</p>
<form method="post" action="${entryPath}/withdraw" data-testid="withdraw-form">
<div class="dialog-actions">
<a class="button-secondary" href="${entryPath}" data-testid="withdraw-cancel">Cancel</a>
<button type="submit" class="button-primary" data-submitting-label="Withdrawing…" data-testid="withdraw-confirm">Withdraw</button>
</div>
</form>`;
  return layout({ title, eventName: event.name, eventDate: event.eventDate, body });
}
