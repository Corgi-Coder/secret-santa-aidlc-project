// S2 Organizer page (US1.2, US1.4-US1.7, US6.3, W2). U1 built Your links and
// Start the draw; U2 adds the scripts-off notice, Who has joined with the
// take-part choice, Gift expectations, Questions for guests, After the party
// and the locked view. U4 builds the draw bar's three states and the "Start
// the draw?" dialog. It receives names and counts only, never answers,
// emails or matches (BR3.1, NFR1.1, NFR1.2). U5 adds "Lost a link?", which
// alone receives each guest's id, name, email and personal link (revision 2,
// BR1.1, AC6.1.2); still no answer or match. U5 revision 2 also marks the
// three parts the page's live update refreshes with data-live-part (BR5.1).
import { html, layout, copyLink, plural } from './render.js';
import { takePartStatus, MAX_QUESTIONS } from '../logic/questions.js';
import { drawBarState, readyText, drawConfirmText, missingAnswersText, TOO_FEW_MESSAGE } from '../logic/draw-rules.js';
import { deleteEventText } from './delete-event.js';

const LOCKED_TEXT = 'The draw has started. Everything is locked.'; // BR6.1

// A polite live region for one section's save status (BR6.3, NFR4.1).
const saveStatus = (testId) => html`<span class="save-status" aria-live="polite" data-save-status data-testid="${testId}"></span>`;

// C-04 Confirm dialog shell: native <dialog>, opened by site.js (NFR4.1).
function confirmDialog({ id, title, text, textTestId, actions, testId }) {
  return html`<dialog class="confirm-dialog" aria-labelledby="${id}-title" data-testid="${testId}">
<h2 id="${id}-title">${title}</h2>
<p data-testid="${textTestId}">${text}</p>
${actions}
</dialog>`;
}

function dialogButtons(prefix, confirmText) {
  return html`<div class="dialog-actions">
<button type="button" class="button-secondary" data-testid="${prefix}-cancel">Cancel</button>
<button type="button" class="button-primary" data-testid="${prefix}-confirm">${confirmText}</button>
</div>`;
}

// BR3.1: heading with the total, then the names in the given order.
function whoJoined(names) {
  const heading = names.length === 0 ? 'Who has joined' : `Who has joined: ${plural(names.length, 'person', 'people')}`;
  const list = names.length === 0
    ? html`<p data-testid="who-joined-empty">No one has joined yet. Share the event link.</p>`
    : html`<ul class="joined-names" data-testid="joined-names">
${names.map((guest) => html`<li class="joined-name">${guest.name}</li>`)}
</ul>`;
  return html`<h2 id="who-joined-heading" data-testid="who-joined-heading">${heading}</h2>
${list}`;
}

// BR4.1, BR4.3, C-08: radios that save on change, and the status line.
function takePart({ event, joined, basePath, drawn }) {
  const status = takePartStatus(event.organizerTakesPart, joined, drawn);
  if (drawn) {
    return html`<p class="take-part-locked" data-testid="take-part-locked">${status.text}</p>`;
  }
  const radio = (value, label, checked) => html`<div class="radio-option">
<input type="radio" id="organizer-take-part-${value}" name="takingPart" value="${value}"${checked ? html` checked` : ''} data-testid="take-part-${value}">
<label for="organizer-take-part-${value}">${label}</label>
</div>`;
  return html`<fieldset class="take-part-choice" data-save-scope data-save-url="${basePath}/take-part" data-joined="${joined ? 'true' : 'false'}" data-testid="take-part">
<legend>Will you take part in the draw yourself?</legend>
${radio('yes', "Yes, I'll join like a guest", event.organizerTakesPart)}
${radio('no', "No, I'm only organizing", !event.organizerTakesPart)}
<p class="take-part-status" data-testid="take-part-status"><span class="take-part-status-text" data-testid="take-part-status-text">${status?.text ?? ''}</span> <a href="${basePath}/join" data-testid="organizer-join-link"${status?.joinLink ? '' : html` hidden`}>Join from the event page</a> ${saveStatus('take-part-save-status')}</p>
</fieldset>
${confirmDialog({
    id: 'stop-taking-part',
    title: 'Stop taking part?',
    text: 'Your entry and answers will be removed, as if you withdrew.',
    textTestId: 'stop-taking-part-dialog-text',
    actions: dialogButtons('stop-taking-part', 'Stop taking part'),
    testId: 'stop-taking-part-dialog'
  })}`;
}

// Owner request 2026-12-24: the optional party date, autosaved when it
// changes; it stays editable after the draw.
function partyDate({ event, basePath }) {
  return html`<section class="page-section" aria-labelledby="date-heading">
<h2 id="date-heading">Party date</h2>
<div class="save-field" data-save-scope>
<input type="date" id="field-eventDate" value="${event.eventDate ?? ''}" aria-labelledby="date-heading" aria-describedby="hint-eventDate" data-save-url="${basePath}/date" data-testid="event-date-input">
<p class="field-hint" id="hint-eventDate">Optional. Guests see a countdown to it, and the event is removed 30 days after it. Without a date, the event is removed 30 days after the draw, or 90 days after it was created if the draw never runs.</p>
<p class="save-line">${saveStatus('date-save-status')}</p>
</div>
</section>`;
}

// BR1.2, C-01: autosaved when focus leaves it.
function expectations({ event, basePath, drawn }) {
  const control = drawn
    ? html`<p class="typed-text" data-testid="gift-expectations-text">${event.giftExpectations}</p>`
    : html`<div class="save-field" data-save-scope>
<textarea id="field-giftExpectations" rows="3" aria-labelledby="expectations-heading" aria-describedby="hint-giftExpectations" data-save-url="${basePath}/expectations" data-testid="gift-expectations-input">${event.giftExpectations}</textarea>
<p class="field-hint" id="hint-giftExpectations">Up to 2,000 characters</p>
<p class="save-line">${saveStatus('expectations-save-status')}</p>
</div>`;
  return html`<section class="page-section" aria-labelledby="expectations-heading">
<h2 id="expectations-heading">Gift expectations</h2>
${control}
</section>`;
}

// One editable question row (C-03). Ids come from the position, never from
// typed text; the template row has none until site.js gives it some.
function questionRow(question, number, answered) {
  const id = question ? `-${number}` : '';
  const label = question ? `Question ${number}` : 'New question';
  const required = question ? question.required : true;
  return html`<li class="question-row" data-save-scope${question ? html` data-question-id="${question.questionId}" data-answered="${answered ? 'true' : 'false'}"` : ''} data-testid="question-row">
<span class="question-number" aria-hidden="true">${question ? number : ''}</span>
<label class="visually-hidden question-text-label"${question ? html` for="question-text${id}"` : ''}>${label}</label>
<input type="text" class="question-text"${question ? html` id="question-text${id}"` : ''} value="${question ? question.text : ''}" data-testid="question-text-input">
<label class="visually-hidden question-required-label"${question ? html` for="question-required${id}"` : ''}>${label}: required or optional</label>
<select class="question-required"${question ? html` id="question-required${id}"` : ''} data-testid="question-required-select">
<option value="required"${required ? html` selected` : ''}>Required</option>
<option value="optional"${required ? '' : html` selected`}>Optional</option>
</select>
<button type="button" class="button-secondary question-delete" data-testid="question-delete-button">Delete</button>
${saveStatus('question-save-status')}
</li>`;
}

// BR2.1-BR2.3, C-03, C-04: the question editor, or plain text once drawn.
function questionsSection({ questions, answeredIds, basePath, drawn }) {
  if (drawn) {
    return html`<section class="page-section" aria-labelledby="questions-heading">
<h2 id="questions-heading">Questions for guests</h2>
<ol class="question-list" data-testid="question-list-locked">
${questions.map((question) => html`<li class="typed-text">${question.text} (${question.required ? 'Required' : 'Optional'})</li>`)}
</ol>
</section>`;
  }
  const full = questions.length >= MAX_QUESTIONS;
  return html`<section class="page-section" aria-labelledby="questions-heading" data-testid="questions-section">
<h2 id="questions-heading">Questions for guests</h2>
<ol class="question-list" data-questions-url="${basePath}/questions" data-testid="question-list">
${questions.map((question, index) => questionRow(question, index + 1, answeredIds.has(question.questionId)))}
</ol>
<template data-testid="question-row-template">${questionRow(null)}</template>
<div class="question-actions">
<button type="button" class="button-secondary" data-testid="add-question-button"${full ? html` hidden` : ''}>+ Add a question</button>
<p class="question-limit" data-testid="question-limit"${full ? '' : html` hidden`}>You've reached the limit of 20 questions.</p>
<span class="question-count" data-testid="question-count">${questions.length} of ${MAX_QUESTIONS}</span>
</div>
${confirmDialog({
    id: 'delete-question',
    title: 'Delete this question?',
    text: '',
    textTestId: 'delete-question-dialog-text',
    actions: dialogButtons('delete-question', 'Delete'),
    testId: 'delete-question-dialog'
  })}
</section>`;
}

// U5 revision 2 (Q5 = A), W1, BR1.1-BR1.5, C-02: "Lost a link?". One
// warning, then a numbered list styled like "Questions for guests", one row
// per guest with "name (email)", their personal link in a read-only field
// labelled "<name>'s personal link", and Copy. Ids and test ids come from the
// row number, never from typed text; name, email and link go through `html`
// as plain text (NFR3.1). The same before and after the draw, with no match
// (AC6.1.3). The heading takes focus when a live update removes the focused
// row (BR5.1, NFR4.1).
export const LOST_LINK_WARNING = "Send each link only to that guest. If you open one yourself, you'll see who they're buying for.";

function lostLink({ linkRows }) {
  const list = linkRows.length === 0
    ? html`<p data-testid="lost-link-empty">No one has joined yet.</p>`
    : html`<p class="lost-link-warning" data-testid="lost-link-warning">${LOST_LINK_WARNING}</p>
<ol class="question-list guest-link-list" data-testid="guest-link-list">
${linkRows.map((row, index) => html`<li class="question-row guest-link-row" data-guest-id="${row.guestId}" data-testid="guest-link-row">
<span class="question-number" aria-hidden="true">${index + 1}</span>
<p class="guest-link-name">${row.name} (${row.email})</p>
${copyLink({ id: `guest-link-${index + 1}`, label: `${row.name}'s personal link`, value: row.link, testId: `guest-link-${index + 1}` })}
</li>`)}
</ol>`;
  return html`<section class="page-section" aria-labelledby="lost-link-heading" data-testid="lost-link-section" data-live-part="lost-link">
<h2 id="lost-link-heading" tabindex="-1">Lost a link?</h2>
${list}
</section>`;
}

// W6, BR5.1: a link to the plain confirmation page; site.js opens the
// dialog instead when scripts run. Available before and after the draw.
function afterTheParty({ basePath, guestCount }) {
  return html`<section class="page-section" aria-labelledby="after-party-heading">
<h2 id="after-party-heading">After the party</h2>
<p class="after-party-row">Delete this event and everyone's details. <a class="button-secondary" href="${basePath}/delete" data-testid="delete-event-button">Delete event</a></p>
<dialog class="confirm-dialog" aria-labelledby="delete-event-title" data-testid="delete-event-dialog">
<h2 id="delete-event-title">Delete this event?</h2>
<p>${deleteEventText(guestCount)}</p>
<form method="post" action="${basePath}/delete" data-testid="delete-event-dialog-form">
<div class="dialog-actions">
<button type="button" class="button-secondary" data-testid="delete-event-dialog-cancel">Cancel</button>
<button type="submit" class="button-primary" data-testid="delete-event-dialog-confirm">Delete event</button>
</div>
</form>
</dialog>
</section>`;
}

// U4 BR2.1, BR2.2, C-04: "Start the draw?" opened by site.js from the Start
// the draw link. It gets only the two counts, never names (NFR1.2); the
// warning line is there only when someone is missing a required answer.
function startDrawDialog({ basePath, count, missingCount }) {
  const missing = missingAnswersText(missingCount);
  return html`<dialog class="confirm-dialog" aria-labelledby="start-draw-title" aria-describedby="start-draw-text${missing ? ' start-draw-missing' : ''}" data-testid="start-draw-dialog">
<h2 id="start-draw-title">Start the draw?</h2>
<p id="start-draw-text" data-testid="start-draw-dialog-text">${drawConfirmText(count)}</p>
${missing ? html`<p id="start-draw-missing" class="draw-missing-answers" data-testid="start-draw-dialog-missing">${missing}</p>` : ''}
<form method="post" action="${basePath}/draw" data-testid="start-draw-dialog-form">
<div class="dialog-actions">
<button type="button" class="button-secondary" data-testid="start-draw-dialog-cancel">Cancel</button>
<button type="button" class="button-primary" data-testid="start-draw-dialog-confirm">Start the draw</button>
</div>
</form>
</dialog>`;
}

// U4 W1, C-07, BR1.1, BR3.3, BR4.1: the last section of <main>, so it is
// reached last by Tab (A7). The text is a polite live region (NFR4.1). Too
// few: a disabled button described by the text, inside no form. Ready: a
// link to the no-script confirmation page (BR2.3) that site.js turns into
// the dialog. Locked: the text only, never any match (NFR1.1).
function drawBar({ basePath, count, missingCount, drawn }) {
  const state = drawBarState({ count, drawn });
  const statusText = { 'too-few': TOO_FEW_MESSAGE, ready: readyText(count), locked: LOCKED_TEXT }[state];
  const control = {
    'too-few': html`<button type="button" class="button-primary" disabled aria-describedby="draw-status" data-testid="start-draw-button">Start the draw</button>`,
    ready: html`<a class="button-primary" href="${basePath}/draw" data-testid="start-draw-button">Start the draw</a>
${startDrawDialog({ basePath, count, missingCount })}`,
    locked: ''
  }[state];
  // U5 BR5.1: a live part; its state tells the live update a draw happened.
  return html`<section class="draw-bar" aria-label="Draw" data-testid="draw-bar" data-live-part="draw-bar" data-draw-state="${state}">
<p id="draw-status" class="draw-status" role="status" data-testid="draw-status">${statusText}</p>
${control}
</section>`;
}

export function renderOrganizer({
  event,
  organizerLink,
  eventLink,
  basePath,
  names = [],
  linkRows = [],
  questions = [],
  answeredIds = new Set(),
  joined = false,
  missingCount = 0,
  message
}) {
  const drawn = event.status === 'drawn';
  const body = html`<h1>${event.name} — Organizer</h1>
<noscript><p class="status-message status-info" data-testid="scripts-off-notice">Turn on JavaScript in your browser to change these settings.</p></noscript>
${message ? html`<div class="status-message status-error" role="alert" data-testid="draw-message"><span aria-hidden="true">⚠</span> ${message}</div>` : ''}
<section class="page-section" aria-labelledby="links-heading">
<h2 id="links-heading" tabindex="-1">Your links</h2>
${copyLink({ id: 'organizer-link', label: 'Organizer link — keep this private', value: organizerLink, testId: 'organizer-link' })}
${copyLink({ id: 'event-link', label: 'Event link — share with guests', value: eventLink, testId: 'event-link' })}
</section>
<section class="page-section" aria-labelledby="who-joined-heading">
<div class="who-joined" data-live-part="who-joined" data-joined-count="${names.length}">
${whoJoined(names)}
</div>
${takePart({ event, joined, basePath, drawn })}
</section>
${partyDate({ event, basePath })}
${expectations({ event, basePath, drawn })}
${questionsSection({ questions, answeredIds, basePath, drawn })}
${lostLink({ linkRows })}
${afterTheParty({ basePath, guestCount: names.length })}
${drawBar({ basePath, count: names.length, missingCount, drawn })}`;
  return layout({ title: `${event.name} — Organizer`, eventName: event.name, eventDate: event.eventDate, body, mainClass: 'page-main--draw-bar' });
}
