// S1 Create event (US1.1, WF2). Wording from refined mockups S1.
import { html, layout, errorSummary, fieldError, fieldId, describedBy, textField, submitButton } from './render.js';
import { MAX_QUESTIONS } from '../logic/questions.js';
import { EVENTS_FULL_MESSAGE } from '../blocks/event.js';

// Host feedback 2026-12-24: question rows on the create form. Three show at
// first; the rest wait, hidden, behind "+ Add a question" (shown by
// public/site.js). A refused form shows every row up to the last typed one.
const FIRST_ROWS = 3;

function questionRow(number, values, errors, shown) {
  const field = `question-${number}`;
  const invalid = errors.some((item) => item.field === field);
  const described = describedBy(errors, field, null);
  const optional = values[`required-${number}`] === 'optional';
  return html`<li class="question-row new-question-row" data-new-question-row data-testid="new-question-row"${shown ? '' : html` hidden`}>
<label for="${fieldId(field)}"><span class="question-number" aria-hidden="true">${number}</span><span class="visually-hidden">Question ${number}</span></label>
<input type="text" class="question-text" id="${fieldId(field)}" name="${field}" value="${values[field] ?? ''}" autocomplete="off"${described ? html` aria-describedby="${described}"` : ''}${invalid ? html` aria-invalid="true"` : ''} data-testid="new-question-text">
<label class="visually-hidden" for="${fieldId(`required-${number}`)}">Question ${number}: required or optional</label>
<select class="question-required" id="${fieldId(`required-${number}`)}" name="required-${number}" data-testid="new-question-required">
<option value="required"${optional ? '' : html` selected`}>Required</option>
<option value="optional"${optional ? html` selected` : ''}>Optional</option>
</select>
${fieldError(errors, field)}
</li>`;
}

function questionRows(values, errors) {
  const typed = Array.from({ length: MAX_QUESTIONS }, (_, index) => index + 1)
    .filter((number) => typeof values[`question-${number}`] === 'string' && values[`question-${number}`].trim() !== '');
  const showing = Math.max(FIRST_ROWS, ...typed);
  return html`<fieldset class="new-questions">
<legend>Questions for guests (optional)</legend>
<p class="field-hint">Guests answer these when they join. You can also add or change questions later on the organizer page.</p>
<ol class="question-list" data-testid="new-question-list">
${Array.from({ length: MAX_QUESTIONS }, (_, index) => questionRow(index + 1, values, errors, index < showing))}
</ol>
<button type="button" class="button-secondary" data-testid="new-question-add" hidden>+ Add a question</button>
</fieldset>`;
}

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
${textField({ field: 'eventDate', name: 'eventDate', label: 'Party date (optional)', hint: 'Guests see a countdown to it. The event is removed 30 days after this date.', value: values.eventDate, errors, testId: 'event-date-input', type: 'date' })}
${textField({ field: 'giftExpectations', name: 'giftExpectations', label: 'Gift expectations (optional)', hint: 'Up to 2,000 characters', value: values.giftExpectations, errors, testId: 'gift-expectations-input', multiline: true })}
<fieldset class="take-part-choice">
<legend>Will you take part in the draw yourself?</legend>
${choice('yes', "Yes, I'll join like a guest", 'take-part-yes', fieldId('takingPart'))}
${choice('no', "No, I'm only organizing", 'take-part-no', `${fieldId('takingPart')}-no`)}
${fieldError(errors, 'takingPart')}
</fieldset>
${questionRows(values, errors)}
<div class="form-actions">
${submitButton({ text: 'Create event', submittingText: 'Creating…', testId: 'create-event-button' })}
</div>
</form>`;
  return layout({ title: 'Create your event', body });
}

// Owner request 2026-12-24: shown instead of the form at the event cap.
export function renderEventsFull() {
  const body = html`<h1>No room for a new event just now</h1>
<p class="status-message status-info" data-testid="events-full">${EVENTS_FULL_MESSAGE}</p>
<p>Old events are removed automatically, so space frees up over time.</p>`;
  return layout({ title: 'No room for a new event', body });
}
