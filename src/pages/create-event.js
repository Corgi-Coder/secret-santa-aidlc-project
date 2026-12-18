// S1 Create event (US1.1, WF2). Wording from refined mockups S1.
import { html, layout, errorSummary, fieldError, fieldId, textField, submitButton } from './render.js';

// `values` holds exactly what was typed, so a refused form keeps it (BR5.3).
export function renderCreateEvent({ values = {}, errors = [] } = {}) {
  const choice = (value, label, testId, id) => html`<div class="radio-option">
<input type="radio" id="${id}" name="takingPart" value="${value}"${values.takingPart === value ? html` checked` : ''} data-testid="${testId}">
<label for="${id}">${label}</label>
</div>`;
  const body = html`<h1>Create your Secret Santa event</h1>
${errorSummary(errors)}
<form class="create-event-form" method="post" action="/events" novalidate data-testid="create-event-form">
${textField({ field: 'name', name: 'name', label: 'Event name', hint: 'Up to 60 characters', value: values.name, errors, testId: 'event-name-input' })}
${textField({ field: 'giftExpectations', name: 'giftExpectations', label: 'Gift expectations (optional)', hint: 'Up to 2,000 characters', value: values.giftExpectations, errors, testId: 'gift-expectations-input', multiline: true })}
<fieldset class="take-part-choice">
<legend>Will you take part in the draw yourself?</legend>
${choice('yes', "Yes, I'll join like a guest", 'take-part-yes', fieldId('takingPart'))}
${choice('no', "No, I'm only organizing", 'take-part-no', `${fieldId('takingPart')}-no`)}
${fieldError(errors, 'takingPart')}
</fieldset>
<div class="form-actions">
${submitButton({ text: 'Create event', submittingText: 'Creating…', testId: 'create-event-button' })}
</div>
</form>`;
  return layout({ title: 'Create your event', body });
}
