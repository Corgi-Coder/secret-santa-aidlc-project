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

// ---- Organizer page (U2: W3-W6, BR6.3, C-01, C-03, C-04, C-08) -----------
// Saves go out as JSON in the background. Every value goes in and out as
// plain text (textContent, value, JSON), never as markup (NFR3.1).

const MAX_QUESTIONS = 20; // BR2.1, mirrors src/logic/questions.js
const SAVING = 'Saving…';
const SAVED = 'Saved ✓';
const SAVE_FAILED = 'Not saved: something went wrong. Try again.'; // BR6.3
const byTestId = (root, id) => root.querySelector(`[data-testid="${id}"]`);

function showStatus(statusEl, state, text) {
  if (statusEl) {
    statusEl.textContent = text;
    statusEl.setAttribute('data-state', state);
  }
}

// Sends one change and shows its outcome in the section's live region.
// Answers the response data on success, or null; a drawn refusal or a
// not-found reloads the page into its current state (BR6.1, BR6.3).
async function saveChange({ fetchFn, reload }, statusEl, method, url, body) {
  showStatus(statusEl, 'saving', SAVING);
  let status;
  let data = null;
  try {
    const init = { method, headers: { 'content-type': 'application/json' } };
    if (body !== undefined) {
      init.body = JSON.stringify(body);
    }
    const response = await fetchFn(url, init);
    status = response.status;
    if (status !== 204) {
      data = await response.json().catch(() => null);
    }
  } catch {
    showStatus(statusEl, 'error', SAVE_FAILED);
    return null;
  }
  if (status >= 200 && status < 300) {
    showStatus(statusEl, 'saved', SAVED);
    return data ?? {};
  }
  if (status === 404 || (status === 409 && data?.reason === 'drawn')) {
    reload();
    return null;
  }
  const message = status === 400 ? data?.fields?.[0]?.message : data?.message;
  showStatus(statusEl, 'error', typeof message === 'string' ? message : SAVE_FAILED);
  return null;
}

// One save in flight per section; a change made meanwhile is sent after it
// (NFR10.4). `run` answers a promise, or nothing when there is nothing to send.
function serialSaver(run) {
  let inFlight = false;
  let queued = false;
  return async function trigger(reason) {
    if (inFlight) {
      queued = true;
      return;
    }
    const pending = run(reason);
    if (!pending) {
      return;
    }
    inFlight = true;
    try {
      await pending;
    } finally {
      inFlight = false;
    }
    if (queued) {
      queued = false;
      await trigger('queued');
    }
  };
}

// A native dialog (C-04). Cancel, or Escape (the "close" event), runs
// onCancel; focus goes back to whatever onCancel names (NFR4.1).
function wireDialog(dialog, prefix, { onCancel, onConfirm }) {
  let open = false;
  const cancel = () => {
    if (!open) {
      return;
    }
    open = false;
    if (dialog.open) {
      dialog.close();
    }
    onCancel()?.focus();
  };
  byTestId(dialog, `${prefix}-cancel`)?.addEventListener('click', cancel);
  dialog.addEventListener('close', cancel);
  byTestId(dialog, `${prefix}-confirm`)?.addEventListener('click', () => {
    open = false;
    dialog.close();
    onConfirm?.();
  });
  return {
    show() {
      open = true;
      dialog.showModal();
    }
  };
}

// W3, BR1.2, C-01: saved when focus leaves the field, if it changed.
function wireExpectations(doc, net) {
  const field = byTestId(doc, 'gift-expectations-input');
  if (!field) {
    return;
  }
  const statusEl = field.closest('[data-save-scope]')?.querySelector('[data-save-status]');
  let saved = field.value;
  const trigger = serialSaver(() => {
    const value = field.value;
    if (value === saved) {
      return null;
    }
    return saveChange(net, statusEl, 'PATCH', field.getAttribute('data-save-url'), { value }).then((data) => {
      if (data) {
        saved = value;
      }
    });
  });
  field.addEventListener('blur', () => trigger('blur'));
}

// W5, BR4.1, BR4.3, C-08: the choice saves at once; No after joining asks
// first. The status line mirrors takePartStatus in src/logic/questions.js.
function wireTakePart(doc, net) {
  const fieldset = byTestId(doc, 'take-part');
  if (!fieldset) {
    return;
  }
  const yes = byTestId(fieldset, 'take-part-yes');
  const no = byTestId(fieldset, 'take-part-no');
  const statusText = byTestId(fieldset, 'take-part-status-text');
  const joinLink = byTestId(fieldset, 'organizer-join-link');
  const statusEl = byTestId(fieldset, 'take-part-save-status');
  const url = fieldset.getAttribute('data-save-url');
  let saved = yes.checked;
  const showChoice = (takingPart) => {
    yes.checked = takingPart;
    no.checked = !takingPart;
  };
  const save = async (takingPart) => {
    const data = await saveChange(net, statusEl, 'PUT', url, { takingPart });
    if (!data) {
      showChoice(saved);
      return;
    }
    saved = data.takingPart === true;
    const joined = data.joined === true;
    fieldset.setAttribute('data-joined', String(joined));
    showChoice(saved);
    statusText.textContent = !saved ? '' : joined ? 'You have joined.' : "You haven't joined yet.";
    joinLink.hidden = !(saved && !joined);
  };
  const dialogEl = byTestId(doc, 'stop-taking-part-dialog');
  const confirmStop = dialogEl && wireDialog(dialogEl, 'stop-taking-part', {
    onCancel: () => {
      showChoice(true); // Cancel puts the radio back to Yes
      return yes;
    },
    onConfirm: () => save(false)
  });
  yes.addEventListener('change', () => {
    if (yes.checked) {
      save(true);
    }
  });
  no.addEventListener('change', () => {
    if (!no.checked) {
      return;
    }
    if (fieldset.getAttribute('data-joined') === 'true' && confirmStop) {
      confirmStop.show();
      return;
    }
    save(false);
  });
}

// W4, BR2.1-BR2.3, C-03: the question editor.
function wireQuestions(doc, net) {
  const list = byTestId(doc, 'question-list');
  const template = byTestId(doc, 'question-row-template');
  if (!list || !template) {
    return;
  }
  const questionsUrl = list.getAttribute('data-questions-url');
  const addButton = byTestId(doc, 'add-question-button');
  const limit = byTestId(doc, 'question-limit');
  const count = byTestId(doc, 'question-count');
  const rows = () => list.querySelectorAll('[data-testid="question-row"]');
  let newIds = 0;

  // Numbers, labels, the "N of 20" count and the limit line follow the rows.
  const refresh = () => {
    const all = rows();
    all.forEach((row, index) => {
      const number = index + 1;
      row.querySelector('.question-number').textContent = String(number);
      row.querySelector('.question-text-label').textContent = `Question ${number}`;
      row.querySelector('.question-required-label').textContent = `Question ${number}: required or optional`;
    });
    const stored = all.filter((row) => row.getAttribute('data-question-id') !== null).length;
    count.textContent = `${stored} of ${MAX_QUESTIONS}`;
    const full = all.length >= MAX_QUESTIONS;
    addButton.hidden = full;
    limit.hidden = !full;
  };

  // BR2.3: the dialog names the wording as text, and the answers only when
  // a guest has answered.
  let pendingDelete = null;
  const deleteDialogEl = byTestId(doc, 'delete-question-dialog');
  const deleteText = byTestId(doc, 'delete-question-dialog-text');
  const confirmDelete = wireDialog(deleteDialogEl, 'delete-question', {
    onCancel: () => {
      const button = pendingDelete?.button;
      pendingDelete = null;
      return button;
    },
    onConfirm: async () => {
      const { row, button, id } = pendingDelete;
      pendingDelete = null;
      const statusEl = row.querySelector('[data-save-status]');
      const done = await saveChange(net, statusEl, 'DELETE', `${questionsUrl}/${encodeURIComponent(id)}`);
      if (!done) {
        button.focus();
        return;
      }
      row.remove();
      refresh();
      addButton.focus();
    }
  });

  const wireRow = (row) => {
    const input = byTestId(row, 'question-text-input');
    const select = byTestId(row, 'question-required-select');
    const statusEl = row.querySelector('[data-save-status]');
    const deleteButton = byTestId(row, 'question-delete-button');
    const saved = { text: input.value, required: select.value === 'required' };
    const id = () => row.getAttribute('data-question-id');

    const trigger = serialSaver((reason) => {
      const text = input.value;
      const required = select.value === 'required';
      if (id() === null) {
        if (text.trim() === '') {
          if (reason === 'blur') {
            row.remove(); // BR2.1: an empty new row goes, with no request
            refresh();
          }
          return null;
        }
        return saveChange(net, statusEl, 'POST', questionsUrl, { text, required }).then((question) => {
          if (question) {
            row.setAttribute('data-question-id', question.questionId);
            row.setAttribute('data-answered', 'false');
            saved.text = question.text;
            saved.required = question.required;
            refresh();
          }
        });
      }
      const body = {};
      if (text !== saved.text) {
        body.text = text;
      }
      if (required !== saved.required) {
        body.required = required;
      }
      if (Object.keys(body).length === 0) {
        return null;
      }
      return saveChange(net, statusEl, 'PATCH', `${questionsUrl}/${encodeURIComponent(id())}`, body).then((question) => {
        if (question) {
          Object.assign(saved, body);
        }
      });
    });
    input.addEventListener('blur', () => trigger('blur'));
    select.addEventListener('change', () => trigger('change'));

    deleteButton.addEventListener('click', () => {
      if (id() === null) {
        row.remove(); // nothing stored yet
        refresh();
        addButton.focus();
        return;
      }
      const wording = `'${input.value}'`;
      deleteText.textContent = row.getAttribute('data-answered') === 'true'
        ? `${wording} and every guest's answer to it will be removed. This can't be undone.`
        : `${wording} will be removed.`;
      pendingDelete = { row, button: deleteButton, id: id() };
      confirmDelete.show();
    });
  };

  rows().forEach(wireRow);
  addButton.addEventListener('click', () => {
    const row = template.content.firstElementChild.cloneNode(true);
    newIds += 1;
    const input = byTestId(row, 'question-text-input');
    const select = byTestId(row, 'question-required-select');
    input.setAttribute('id', `question-text-new-${newIds}`);
    select.setAttribute('id', `question-required-new-${newIds}`);
    row.querySelector('.question-text-label').setAttribute('for', `question-text-new-${newIds}`);
    row.querySelector('.question-required-label').setAttribute('for', `question-required-new-${newIds}`);
    list.appendChild(row);
    wireRow(row);
    refresh();
    input.focus();
  });
}

// W6, AC6.3.2: the Delete event link opens the dialog when scripts run.
function wireDeleteEvent(doc) {
  const link = byTestId(doc, 'delete-event-button');
  const dialogEl = byTestId(doc, 'delete-event-dialog');
  if (!link || !dialogEl || typeof dialogEl.showModal !== 'function') {
    return; // the link's own confirmation page still works
  }
  const confirm = wireDialog(dialogEl, 'delete-event-dialog', { onCancel: () => link });
  link.addEventListener('click', (event) => {
    event.preventDefault();
    confirm.show();
  });
}

// U4 W2, BR2.1, C-04: the Start the draw link opens "Start the draw?" when
// scripts run; it is there only in the ready bar (too few or locked: nothing
// to wire). Cancel is focused first; Cancel or Escape sends nothing and puts
// focus back on the link (AC4.2.2, AC4.2.3, NFR4.1). No text is changed.
function wireDraw(doc) {
  const link = byTestId(doc, 'start-draw-button');
  const dialogEl = byTestId(doc, 'start-draw-dialog');
  if (!link || !dialogEl || typeof dialogEl.showModal !== 'function') {
    return; // the link's own confirmation page still works (BR2.3)
  }
  const drawForm = byTestId(dialogEl, 'start-draw-dialog-form');
  const confirm = wireDialog(dialogEl, 'start-draw-dialog', {
    onCancel: () => link,
    onConfirm: () => drawForm.submit()
  });
  link.addEventListener('click', (event) => {
    event.preventDefault();
    confirm.show();
    byTestId(dialogEl, 'start-draw-dialog-cancel')?.focus();
  });
}

// U5 W1, BR1.3, C-06: "Lost a link?". The wording mirrors
// src/pages/guest-link.js. Name and link go in as plain text (textContent,
// value), never as markup (NFR3.1).
const NOT_IN_EVENT = 'That guest is no longer in the event. Reload the page to see who has joined.';
const LINK_FAILED = "Couldn't get the link. Try again.";

// Show their link fetches the chosen guest's link and opens the dialog with
// focus on the link field; Close or Escape empties it, so the personal link
// does not stay in the page, and returns focus to the button (NFR4.1, R-06).
// A 404 or any failure is said in the section's alert. Without showModal
// nothing is caught, so the GET form opens the no-script page (BR1.4).
function wireGuestLink(doc, net) {
  const form = byTestId(doc, 'lost-link-form');
  const dialogEl = byTestId(doc, 'guest-link-dialog');
  if (!form || !dialogEl || typeof dialogEl.showModal !== 'function') {
    return;
  }
  const select = byTestId(form, 'lost-link-guest');
  const button = byTestId(form, 'show-link-button');
  const message = byTestId(doc, 'guest-link-message');
  const title = byTestId(dialogEl, 'guest-link-title');
  const input = byTestId(dialogEl, 'guest-link-input');
  const warning = byTestId(dialogEl, 'guest-link-warning');
  const copyStatus = byTestId(dialogEl, 'guest-link-copy-status');
  const lookupUrl = form.getAttribute('data-lookup-url');
  const dialog = wireDialog(dialogEl, 'guest-link-dialog', {
    onCancel: () => {
      input.value = '';
      title.textContent = '';
      warning.textContent = '';
      if (copyStatus) {
        copyStatus.textContent = '';
      }
      return button;
    }
  });

  // Answers { name, link } from the lookup, or the alert text to show.
  const lookUp = async (guestId) => {
    let response;
    try {
      response = await net.fetchFn(`${lookupUrl}/${encodeURIComponent(guestId)}/link`, { headers: { accept: 'application/json' } });
    } catch {
      return LINK_FAILED;
    }
    if (response.status === 404) {
      return NOT_IN_EVENT;
    }
    const data = response.status === 200 ? await response.json().catch(() => null) : null;
    return typeof data?.name === 'string' && typeof data?.link === 'string' ? data : LINK_FAILED;
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    message.textContent = '';
    const found = await lookUp(select.value);
    if (typeof found === 'string') {
      message.textContent = found;
      return;
    }
    title.textContent = `${found.name}'s personal link`;
    input.value = found.link;
    warning.textContent = `Send this only to ${found.name}. If you open it yourself, you'll see who ${found.name} is buying for.`;
    dialog.show();
    input.focus();
  });
}

export function startOrganizer(doc, net) {
  wireExpectations(doc, net);
  wireTakePart(doc, net);
  wireQuestions(doc, net);
  wireDeleteEvent(doc);
  wireDraw(doc);
  wireGuestLink(doc, net);
}

// ---- My entry, S5 (U3: W3, W5, BR2.1, BR2.4, BR2.5, BR3.1, C-04) -----------

// W3, BR2.1: each field saves when it is left, if it changed, through its
// own data-save-url and into its own polite live region. With scripts on,
// "Save changes" is hidden (BR2.4). A drawn refusal or a not-found reloads
// into S6 or S7b (BR2.5, BR3.3).
function wireEntry(doc, net) {
  const form = byTestId(doc, 'entry-form');
  if (!form) {
    return;
  }
  const saveActions = byTestId(form, 'save-changes-actions');
  if (saveActions) {
    saveActions.hidden = true;
  }
  for (const field of form.querySelectorAll('[data-save-url]')) {
    const statusEl = field.closest('[data-save-scope]')?.querySelector('[data-save-status]');
    let saved = field.value;
    const trigger = serialSaver(() => {
      const value = field.value;
      if (value === saved) {
        return null;
      }
      return saveChange(net, statusEl, 'PATCH', field.getAttribute('data-save-url'), { value }).then((data) => {
        if (!data) {
          return;
        }
        saved = typeof data.value === 'string' ? data.value : value;
        if (field.value === value) {
          field.value = saved; // the stored, trimmed text, as plain text (NFR3.1)
        }
      });
    });
    field.addEventListener('blur', () => trigger('blur'));
  }
}

// W5, BR3.1, C-04: the Withdraw link opens the dialog when scripts run.
// The title is set with textContent from data-event-name (NFR3.1); Cancel is
// focused first and focus returns to the link on Cancel or Escape (NFR4.1).
function wireWithdraw(doc) {
  const link = byTestId(doc, 'withdraw-button');
  const dialogEl = byTestId(doc, 'withdraw-dialog');
  if (!link || !dialogEl || typeof dialogEl.showModal !== 'function') {
    return; // the link's own confirmation page still works
  }
  const title = byTestId(dialogEl, 'withdraw-dialog-title');
  const withdrawForm = byTestId(dialogEl, 'withdraw-dialog-form');
  const confirm = wireDialog(dialogEl, 'withdraw-dialog', {
    onCancel: () => link,
    onConfirm: () => withdrawForm.submit()
  });
  link.addEventListener('click', (event) => {
    event.preventDefault();
    title.textContent = `Withdraw from ${dialogEl.getAttribute('data-event-name')}?`;
    confirm.show();
    byTestId(dialogEl, 'withdraw-dialog-cancel')?.focus();
  });
}

export function startEntry(doc, net) {
  wireEntry(doc, net);
  wireWithdraw(doc);
}

export function start(doc, nav, win) {
  const net = {
    fetchFn: (url, init) => win.fetch(url, init),
    reload: () => win.location.reload()
  };
  startOrganizer(doc, net);
  startEntry(doc, net);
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
