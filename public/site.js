// Progressive enhancement only: every page works without this script
// (NFR5.1). It reads elements by fixed selectors and never builds markup or
// selectors from values (NFR3.3).

const SUBMITTING = '[data-submitting-label]';
const ORIGINAL_LABEL = 'data-original-label';

// BR5.2: show the "…ing" label and disable the button while waiting; a
// second press is stopped (NFR10.4).
export function handleSubmit(event) {
  const button = event.currentTarget.querySelector(SUBMITTING);
  if (!button) {
    return;
  }
  if (button.disabled) {
    event.preventDefault();
    return;
  }
  button.setAttribute(ORIGINAL_LABEL, button.textContent);
  button.textContent = button.getAttribute('data-submitting-label');
  button.disabled = true;
}

// A page shown again from the browser's history gets its buttons back.
export function restoreButtons(doc) {
  for (const button of doc.querySelectorAll(SUBMITTING)) {
    const original = button.getAttribute(ORIGINAL_LABEL);
    if (original !== null) {
      button.textContent = original;
    }
    button.disabled = false;
  }
}

// BR5.4: copy the link and say "Copied" in the polite live region; when
// copying fails, select the text so it can be copied by hand.
export async function copyLink(button, clipboard) {
  const container = button.closest('.copy-link');
  const input = container.querySelector('input');
  const status = container.querySelector('.copy-status');
  try {
    if (!clipboard || typeof clipboard.writeText !== 'function') {
      throw new Error('clipboard unavailable');
    }
    await clipboard.writeText(input.value);
    status.textContent = 'Copied';
  } catch {
    status.textContent = '';
    input.focus();
    input.select();
  }
}

// BR5.3: focus moves to the error summary when the page has one.
export function focusErrorSummary(doc) {
  const summary = doc.querySelector('[data-testid="error-summary"]');
  if (!summary) {
    return false;
  }
  summary.focus();
  return true;
}

export function start(doc, nav, win) {
  focusErrorSummary(doc);
  for (const form of doc.querySelectorAll('form')) {
    form.addEventListener('submit', handleSubmit);
  }
  for (const button of doc.querySelectorAll('.copy-button')) {
    button.addEventListener('click', () => copyLink(button, nav.clipboard));
  }
  win.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      restoreButtons(doc);
    }
  });
}

if (typeof document !== 'undefined') {
  start(document, navigator, window);
}
