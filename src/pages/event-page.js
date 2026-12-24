// S3 Event page with the join form (US2.2, WF3, WF4). Receives only the
// event's public fields, its questions and the number who joined, never a
// secret or a guest's details (NFR2.4; U3 BR1.1, NFR1.1).
import { html, layout, errorSummary, textField, submitButton } from './render.js';
import { joinedCountText } from '../logic/entry.js';
import { FULL_MESSAGE } from '../blocks/guests.js';

// U2 BR4.2: `action` and `note` serve the organizer-mode join, which posts
// to the organizer's address instead of the event's.
// U3 BR1.1: `joinedCount` adds the count line; BR1.3: `full` replaces the
// form with "This event is full (20 people)." as a page message.
export function renderEventPage({
  event,
  questions,
  values = {},
  errors = [],
  action = `/e/${event.eventId}/join`,
  note,
  joinedCount,
  full = false
}) {
  const joinArea = full
    ? html`<p class="status-message status-info" data-testid="event-full">${FULL_MESSAGE}</p>`
    : html`<h2>Join the Secret Santa</h2>
${note ? html`<p class="status-message status-info" data-testid="organizer-join-note">${note}</p>` : ''}
${errorSummary(errors)}
<form class="join-form" method="post" action="${action}" novalidate data-testid="join-form">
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
  const body = html`<h1>${event.name}</h1>
${event.giftExpectations ? html`<p class="gift-expectations">Gift expectations: ${event.giftExpectations}</p>` : ''}
${joinedCount === undefined ? '' : html`<p class="joined-count" data-testid="joined-count">${joinedCountText(joinedCount)}</p>`}
${joinArea}`;
  return layout({ title: event.name, eventName: event.name, eventDate: event.eventDate, body });
}
