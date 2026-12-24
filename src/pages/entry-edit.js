// S5 My entry, before the draw (US3.1, US3.2; BR2.1-BR2.4, BR3.1). Replaces
// U1's read-only entry page. Receives only this guest's own entry (NFR1.2).
// Every value goes in through `html`, so typed text stays text (NFR3.1).
//
// With scripts on, site.js saves each field as it is left (PATCH to its
// data-save-url), hides "Save changes" and opens the C-04 withdraw dialog.
// With scripts off, the form posts every field to the entry address and the
// Withdraw link opens the confirmation page (BR2.4, Q2).
import { html, layout, errorSummary, fieldId, fieldError, describedBy, codeNameLine } from './render.js';

export const INTRO_TEXT = "Changes save as you go. The draw hasn't started yet."; // BR2.1
export const SAVED_TEXT = 'Your changes are saved.'; // BR2.4 (new wording)
export const WITHDRAW_TEXT = 'Your entry and answers will be removed.'; // BR3.1, C-04
export const withdrawTitle = (eventName) => `Withdraw from ${eventName}?`; // BR3.1, C-04

// U2 BR2.4, AC1.5.4: shown in the field's status line until it is answered.
const needsAnswer = html`<span class="needs-answer" data-testid="needs-answer">Needs an answer</span>`;

// One field: label, control with its save address, hint, the polite status
// line (NFR4.1) and, after a no-script save, the "Not saved:" message.
function entryField({ field, label, hint, value, errors, testId, statusTestId, saveUrl, multiline = false, type = 'text', autocomplete = 'off', needs = false }) {
  const id = fieldId(field);
  const hintId = `hint-${field}`;
  const described = describedBy(errors, field, hintId);
  const invalid = errors.some((item) => item.field === field);
  const common = html`id="${id}" name="${field}" aria-describedby="${described}"${invalid ? html` aria-invalid="true"` : ''} data-save-url="${saveUrl}" data-testid="${testId}"`;
  const control = multiline
    ? html`<textarea ${common} rows="3">${value}</textarea>`
    : html`<input ${common} type="${type}" value="${value}" autocomplete="${autocomplete}">`;
  return html`<div class="form-field${invalid ? ' form-field-error' : ''}" data-save-scope>
<label for="${id}">${label}</label>
${control}
<p class="field-hint" id="${hintId}">${hint}</p>
<p class="save-line"><span class="save-status" role="status" aria-live="polite" data-save-status data-testid="${statusTestId}">${needs ? needsAnswer : ''}</span></p>
${fieldError(errors, field)}
</div>`;
}

// C-04 Withdraw dialog (BR3.1): the title is set again by site.js from
// data-event-name with textContent when it opens (NFR3.1).
function withdrawSection({ event, entryPath }) {
  return html`<section class="page-section" aria-labelledby="withdraw-heading">
<h2 id="withdraw-heading">Can't take part?</h2>
<p class="form-actions"><a class="button-secondary" href="${entryPath}/withdraw" data-testid="withdraw-button">Withdraw from event</a></p>
<dialog class="confirm-dialog" aria-labelledby="withdraw-dialog-title" data-event-name="${event.name}" data-testid="withdraw-dialog">
<h2 id="withdraw-dialog-title" data-testid="withdraw-dialog-title">${withdrawTitle(event.name)}</h2>
<p>${WITHDRAW_TEXT}</p>
<form method="post" action="${entryPath}/withdraw" data-testid="withdraw-dialog-form">
<div class="dialog-actions">
<button type="button" class="button-secondary" data-testid="withdraw-dialog-cancel">Cancel</button>
<button type="button" class="button-primary" data-testid="withdraw-dialog-confirm">Withdraw</button>
</div>
</form>
</dialog>
</section>`;
}

// `values` holds what to show in each field: the stored text, or what was
// typed into a refused field (BR2.4). `needsAnswer` is the set of required
// question ids with no answer. `saved` adds "Your changes are saved.".
// Owner request 2026-12-23: `codeName` adds the guest's Santa code name.
export function renderEntryEdit({ event, entryPath, questions, values, needsAnswer: unanswered = new Set(), errors = [], saved = false, codeName }) {
  const save = (field) => `${entryPath}/fields/${field}`;
  const body = html`<h1>Your entry — ${event.name}</h1>
<p class="status-message status-info" data-testid="entry-intro">${INTRO_TEXT}</p>
${codeNameLine(codeName)}
${saved ? html`<p class="status-message" role="status" data-testid="entry-saved">${SAVED_TEXT}</p>` : ''}
${errorSummary(errors)}
<form class="join-form entry-form" method="post" action="${entryPath}" novalidate data-testid="entry-form">
${entryField({ field: 'name', label: 'Your name', hint: 'Up to 60 characters', value: values.name, errors, testId: 'entry-name-input', statusTestId: 'entry-name-status', saveUrl: save('name'), autocomplete: 'name' })}
${entryField({ field: 'email', label: 'Your email', hint: 'For example name@example.com', value: values.email, errors, testId: 'entry-email-input', statusTestId: 'entry-email-status', saveUrl: save('email'), type: 'email', autocomplete: 'email' })}
${questions.map((question) => {
    const field = `answer-${question.questionId}`;
    return entryField({
      field,
      label: question.required ? question.text : `${question.text} (optional)`,
      hint: 'Up to 1,000 characters',
      value: values[field] ?? '',
      errors,
      testId: `entry-answer-input-${question.position}`,
      statusTestId: `entry-answer-status-${question.position}`,
      saveUrl: save(field),
      multiline: true,
      needs: unanswered.has(question.questionId)
    });
  })}
<div class="form-actions" data-testid="save-changes-actions">
<button type="submit" class="button-primary" data-submitting-label="Saving…" data-testid="save-changes-button">Save changes</button>
</div>
</form>
${withdrawSection({ event, entryPath })}`;
  return layout({ title: 'Your entry', eventName: event.name, eventDate: event.eventDate, body });
}
