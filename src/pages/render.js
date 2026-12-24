// The one escaping helper and the shared page parts (NFR3.1, BR5.1,
// BR5.3, BR5.6). Every value goes into a page through `html`; a value skips
// escaping only when it is itself the output of `html`.

import { christmasCountdown, eventCountdown } from '../logic/whimsy.js';

const ENTITIES ={ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

class SafeHtml {
  constructor(text) {
    this.text = text;
  }

  toString() {
    return this.text;
  }
}

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ENTITIES[character]);
}

function renderValue(value) {
  if (value instanceof SafeHtml) {
    return value.text;
  }
  if (Array.isArray(value)) {
    return value.map(renderValue).join('');
  }
  if (value === null || value === undefined || value === false) {
    return '';
  }
  return escapeHtml(value);
}

export function html(strings, ...values) {
  let text = strings[0];
  values.forEach((value, index) => {
    text += renderValue(value) + strings[index + 1];
  });
  return new SafeHtml(text);
}

// The shared frame: skip link first, red header band, one main column.
// U4 NFR5.1: `mainClass` adds a fixed class to <main> (S2 passes
// page-main--draw-bar for the draw bar's bottom padding).
// Owner request 2026-12-23: the countdown band under the header for `today`
// (pages built once at start pass `today: null`, so it never goes stale),
// and the snowman mascot, which site.js makes wave when someone joins. Both
// are decoration: the mascot is hidden from screen readers.
// Owner request 2026-12-24: one hidden, drawn elf that site.js moves onto a
// striped edge now and then; decoration, hidden from screen readers.
// Owner request 2026-12-24: with a party date (`eventDate`), an event
// countdown follows the Christmas one.
export function layout({ title, eventName, eventDate = null, body, mainClass, today = new Date() }) {
  const mainClasses = ['page-main', mainClass].filter(Boolean).join(' ');
  const countdown = christmasCountdown(today);
  const partyCountdown = eventCountdown({ name: eventName, eventDate }, today);
  return html`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} — Secret Santa</title>
<link rel="stylesheet" href="/site.css">
<script src="/site.js" type="module"></script>
</head>
<body>
<a class="skip-link" href="#main" data-testid="skip-link">Skip to main content</a>
<header class="site-header">
<span class="site-title"><span class="star-icon" aria-hidden="true">★</span> Secret Santa</span>
${eventName ? html`<span class="header-event-name">${eventName}</span>` : ''}
</header>
${countdown ? html`<p class="countdown" data-testid="countdown"><span aria-hidden="true">🎄</span> ${countdown}</p>` : ''}
${partyCountdown ? html`<p class="countdown countdown-event" data-testid="event-countdown"><span aria-hidden="true">🎁</span> ${partyCountdown}</p>` : ''}
<main id="main" class="${mainClasses}" tabindex="-1">
${body}
</main>
<div class="elf-window" aria-hidden="true" data-testid="elf" hidden><svg class="elf" viewBox="0 -6 48 50" focusable="false">
<path class="elf-ear" d="M15 30 L5 23 L15 36 Z"/>
<path class="elf-ear" d="M33 30 L43 23 L33 36 Z"/>
<circle class="elf-face" cx="24" cy="32" r="10"/>
<path class="elf-hat" d="M12 25 C14 14 22 6 34 4 C30 10 34 18 36 25 Z"/>
<rect class="elf-band" x="11" y="22" width="26" height="5" rx="2.5"/>
<circle class="elf-pompom" cx="35" cy="4" r="3.5"/>
<circle class="elf-eye" cx="20" cy="31" r="1.6"/>
<circle class="elf-eye" cx="28" cy="31" r="1.6"/>
<circle class="elf-cheek" cx="17" cy="35" r="2"/>
<circle class="elf-cheek" cx="31" cy="35" r="2"/>
<path class="elf-smile" d="M20.5 36.5 Q24 39.5 27.5 36.5"/>
<ellipse class="elf-hand" cx="11" cy="41.5" rx="4.5" ry="3.5"/>
<ellipse class="elf-hand" cx="37" cy="41.5" rx="4.5" ry="3.5"/>
</svg></div>
<div class="mascot" aria-hidden="true" data-testid="mascot"><span class="mascot-bubble">Ho ho ho! Someone new joined!</span><span class="mascot-snowman">⛄</span></div>
</body>
</html>
`.toString();
}

// "1 person", "4 people" (U2 BR3.1, BR5.1).
export const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

export const fieldId = (field) => `field-${field}`;
const errorId = (field) => `error-${field}`;

// BR5.3: a summary at the top linking to each field; focus moves to it
// (site.js). An error with no field is listed without a link.
export function errorSummary(errors) {
  if (!errors || errors.length === 0) {
    return '';
  }
  return html`<div class="error-summary" role="alert" tabindex="-1" data-testid="error-summary">
<ul class="error-list">
${errors.map((error) => html`<li>${error.field ? html`<a href="#${fieldId(error.field)}">${error.message}</a>` : error.message}</li>`)}
</ul>
</div>`;
}

// The message under a field, with a warning icon and the word "Error:".
export function fieldError(errors, field) {
  const error = errors?.find((item) => item.field === field);
  if (!error) {
    return '';
  }
  return html`<p class="field-error" id="${errorId(field)}"><span class="warning-icon" aria-hidden="true">⚠</span> ${error.message}</p>`;
}

export function describedBy(errors, field, hintId) {
  const ids = [hintId, errors?.some((item) => item.field === field) ? errorId(field) : null].filter(Boolean);
  return ids.join(' ');
}

// A text field: label, field, hint and message (BR5.6: labels tied to fields).
export function textField({ field, name, label, hint, value, errors, testId, multiline = false, type = 'text', autocomplete = 'off' }) {
  const id = fieldId(field);
  const hintId = `hint-${field}`;
  const described = describedBy(errors, field, hint ? hintId : null);
  const invalid = errors?.some((item) => item.field === field);
  const control = multiline
    ? html`<textarea id="${id}" name="${name}" rows="3" aria-describedby="${described}"${invalid ? html` aria-invalid="true"` : ''} data-testid="${testId}">${value ?? ''}</textarea>`
    : html`<input id="${id}" name="${name}" type="${type}" value="${value ?? ''}" autocomplete="${autocomplete}" aria-describedby="${described}"${invalid ? html` aria-invalid="true"` : ''} data-testid="${testId}">`;
  return html`<div class="form-field${invalid ? ' form-field-error' : ''}">
<label for="${id}">${label}</label>
${control}
${hint ? html`<p class="field-hint" id="${hintId}">${hint}</p>` : ''}
${fieldError(errors, field)}
</div>`;
}

// C-02 Copy link field (BR5.4): a read-only field, a Copy button and a
// polite live region for "Copied".
export function copyLink({ id, label, value, testId, buttonText = 'Copy' }) {
  return html`<div class="copy-link">
<label for="${id}">${label}</label>
<div class="copy-link-row">
<input id="${id}" type="text" readonly value="${value}" data-testid="${testId}-input">
<button type="button" class="button-secondary copy-button" data-testid="${testId}-copy">${buttonText}</button>
<span class="copy-status" aria-live="polite" data-testid="${testId}-copy-status"></span>
</div>
</div>`;
}

export function submitButton({ text, submittingText, testId }) {
  return html`<button type="submit" class="button-primary" data-submitting-label="${submittingText}" data-testid="${testId}">${text}</button>`;
}

// Owner request 2026-12-23: "Your Santa code name: Agent …" before the draw
// (S4, S5). The name comes from fixed word lists (src/logic/whimsy.js).
export function codeNameLine(codeName) {
  return codeName ? html`<p class="code-name" data-testid="code-name">Your Santa code name: <strong>${codeName}</strong></p>` : '';
}
