// S3 Event page with the join form (US2.2, WF3, WF4). Receives only the
// event's public fields and questions, never a secret (NFR2.4).
import { html, layout, errorSummary, textField, submitButton } from './render.js';

export function renderEventPage({ event, questions, values = {}, errors = [] }) {
  const body = html`<h1>${event.name}</h1>
${event.giftExpectations ? html`<p class="gift-expectations">Gift expectations: ${event.giftExpectations}</p>` : ''}
<h2>Join the Secret Santa</h2>
${errorSummary(errors)}
<form class="join-form" method="post" action="/e/${event.eventId}/join" novalidate data-testid="join-form">
${textField({ field: 'name', name: 'name', label: 'Your name', hint: 'Up to 60 characters', value: values.name, errors, testId: 'guest-name-input', autocomplete: 'name' })}
${textField({ field: 'email', name: 'email', label: 'Your email', hint: 'For example name@example.com', value: values.email, errors, testId: 'guest-email-input', type: 'email', autocomplete: 'email' })}
${questions.map((question) => {
    const field = `answer-${question.questionId}`;
    return textField({
      field,
      name: field,
      label: question.required ? question.text : `${question.text} (optional)`,
      hint: 'Up to 1,000 characters',
      value: values[field],
      errors,
      testId: `answer-input-${question.position}`,
      multiline: true
    });
  })}
<div class="form-actions">
${submitButton({ text: 'Join', submittingText: 'Joining…', testId: 'join-button' })}
</div>
</form>`;
  return layout({ title: event.name, eventName: event.name, body });
}
