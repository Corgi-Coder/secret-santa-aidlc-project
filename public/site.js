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
// Owner request 2026-12-24: the party date saves the same way, also when a
// date is picked.
function wireExpectations(doc, net, testId = 'gift-expectations-input', events = ['blur']) {
  const field = byTestId(doc, testId);
  // S1 Create event has this field too, with no save address: it is sent
  // with the form, never auto-saved (owner's by-hand check, 2026-12-23).
  if (!field || !field.hasAttribute('data-save-url')) {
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
  for (const name of events) {
    field.addEventListener(name, () => trigger(name));
  }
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
// U5 revision 2, BR5.1: `root` is the page, or a draw bar the live update
// has just swapped in.
function wireDraw(root) {
  const link = byTestId(root, 'start-draw-button');
  const dialogEl = byTestId(root, 'start-draw-dialog');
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

// ---- Live organizer page (U5 revision 2: W2, BR5.1, NFR9.1, NFR12.2) ------

// The S2 parts the server marks with data-live-part, in page order.
export const LIVE_PARTS = ['who-joined', 'lost-link', 'draw-bar'];

// BR5.1, pure: for each part, `replace` when the answer's server HTML
// differs from the baseline (the server HTML last taken for it), `keep` when
// it is the same or missing, and `skip` for a changed draw bar while focus
// is inside it or its dialog is open (tried again next time). "Lost a link?"
// is replaced even with focus inside, since focus is restored. `next.drawn`
// says the answer's draw bar is locked; with this page not drawn, that
// reloads the page instead (the draw locks much of S2).
export function planLiveUpdate({ baseline, next, focusInside, dialogOpen, drawnNow }) {
  const reload = next.drawn === true && !drawnNow;
  const actionFor = (part) => {
    const html = next[part];
    if (reload || typeof html !== 'string' || html === baseline[part]) {
      return 'keep';
    }
    return part === 'draw-bar' && (focusInside === part || dialogOpen) ? 'skip' : 'replace';
  };
  return { ...Object.fromEntries(LIVE_PARTS.map((part) => [part, actionFor(part)])), reload };
}

export const LIVE_INTERVAL_MS = 10000; // BR5.1
export const LIVE_TIMEOUT_MS = 8000; // R-03: a hung check is aborted

// Parts are found only by these fixed selectors, never by typed text (NFR3.1).
const liveSelector = (part) => `[data-live-part="${part}"]`;

// R-04: the server HTML of each part as the page was sent, taken before any
// other wiring changes the page; null when the page has no live part.
export function takeLiveBaseline(doc) {
  if (!doc.querySelector('[data-live-part]')) {
    return null;
  }
  const baseline = {};
  for (const part of LIVE_PARTS) {
    const element = doc.querySelector(liveSelector(part));
    if (element) {
      baseline[part] = element.outerHTML;
    }
  }
  return baseline;
}

// BR1.3, C-02: each Copy inside `root` gets its own listener. start() runs
// it on the whole page; the live update on each swapped part only, so no
// button is wired twice (R-02).
export function wireCopyButtons(root, clipboard) {
  for (const button of root.querySelectorAll('.copy-button')) {
    button.addEventListener('click', () => copyLink(button, clipboard));
  }
}

// BR5.1: which control in a "Lost a link?" row had focus, by the row's
// data-guest-id (read with getAttribute, compared as a string, never put in
// a selector), so the same control in that guest's new row can take it.
function noteRowFocus(part, active) {
  if (!part.contains(active) || active === part) {
    return null;
  }
  const row = active.closest('[data-guest-id]');
  if (!row) {
    return { guestId: null };
  }
  return { guestId: row.getAttribute('data-guest-id'), control: active.matches('.copy-button') ? '.copy-button' : 'input' };
}

function restoreRowFocus(fresh, noted) {
  const row = noted.guestId === null
    ? null
    : [...fresh.querySelectorAll('[data-guest-id]')].find((item) => item.getAttribute('data-guest-id') === noted.guestId);
  const target = row?.querySelector(noted.control) ?? fresh.querySelector('h2');
  target?.focus();
}

// U5 revision 2, W2, BR5.1, NFR6.2, NFR9.1: while S2 is visible, read it
// again every 10 s at its own address and swap in Who has joined, "Lost a
// link?" and the draw bar when their server HTML changed. One check at a
// time; none while hidden; one at once when shown again. A 404 (the event
// was deleted) or a newly drawn answer reloads; any other failure changes
// nothing and the next check tries again. The answer is parsed by an inert
// parser and its parts moved in with importNode and replaceWith: no markup
// is built and innerHTML is never set (NFR3.1).
// net: { fetchFn, reload, parseHtml, path, abort, clipboard };
// clock: { setTimeout, clearTimeout }.
export function wireLiveUpdate(doc, net, clock, baseline = takeLiveBaseline(doc)) {
  if (!baseline) {
    return;
  }
  let timer = null;
  let running = false;
  let stopped = false;
  const visible = () => doc.visibilityState !== 'hidden';
  const current = (part) => doc.querySelector(liveSelector(part));

  const stop = () => {
    stopped = true;
    net.reload();
  };

  const apply = (parsed) => {
    const next = {};
    const fresh = {};
    for (const part of LIVE_PARTS) {
      const element = parsed?.querySelector?.(liveSelector(part));
      if (element) {
        fresh[part] = element;
        next[part] = element.outerHTML;
      }
    }
    next.drawn = fresh['draw-bar']?.getAttribute('data-draw-state') === 'locked';
    const active = doc.activeElement;
    const bar = current('draw-bar');
    const plan = planLiveUpdate({
      baseline,
      next,
      focusInside: LIVE_PARTS.find((part) => current(part)?.contains(active)) ?? null,
      dialogOpen: bar?.querySelector('dialog')?.open === true,
      drawnNow: bar?.getAttribute('data-draw-state') === 'locked'
    });
    if (plan.reload) {
      stop();
      return;
    }
    for (const part of LIVE_PARTS) {
      const old = current(part);
      if (plan[part] !== 'replace' || !old) {
        continue;
      }
      const noted = part === 'lost-link' ? noteRowFocus(old, active) : null;
      const swapped = doc.importNode(fresh[part], true);
      old.replaceWith(swapped);
      baseline[part] = next[part];
      if (part === 'lost-link') {
        wireCopyButtons(swapped, net.clipboard);
        if (noted) {
          restoreRowFocus(swapped, noted);
        }
      }
      if (part === 'draw-bar') {
        wireDraw(swapped);
      }
      if (part === 'who-joined' && joinedMore(old.getAttribute('data-joined-count'), swapped.getAttribute('data-joined-count'))) {
        waveMascot(doc, clock); // owner request 2026-12-23
      }
    }
  };

  const checkOnce = async () => {
    const controller = net.abort();
    const abortTimer = clock.setTimeout(() => controller.abort(), LIVE_TIMEOUT_MS);
    let text;
    try {
      const response = await net.fetchFn(net.path(), {
        cache: 'no-store',
        credentials: 'same-origin',
        headers: { accept: 'text/html' },
        signal: controller.signal
      });
      if (response.status === 404) {
        stop();
        return;
      }
      if (response.status !== 200) {
        return;
      }
      text = await response.text();
    } catch {
      return; // NFR9.1: a failed or aborted check is silent
    } finally {
      clock.clearTimeout(abortTimer);
    }
    apply(net.parseHtml(text));
  };

  const schedule = () => {
    clock.clearTimeout(timer);
    timer = !stopped && visible() ? clock.setTimeout(check, LIVE_INTERVAL_MS) : null;
  };

  async function check() {
    timer = null;
    if (running || stopped || !visible()) {
      return;
    }
    running = true;
    try {
      await checkOnce();
    } catch {
      // NFR9.1: an odd answer leaves the page as it is
    } finally {
      running = false;
      schedule();
    }
  }

  doc.addEventListener('visibilitychange', () => {
    clock.clearTimeout(timer);
    timer = null;
    if (visible()) {
      check();
    }
  });
  schedule();
}

// ---- Whimsical touches (owner request 2026-12-23) ---------------------------

// The snowman waves only when Who has joined shows more people than before.
export function joinedMore(before, after) {
  const was = Number.parseInt(before, 10);
  const now = Number.parseInt(after, 10);
  return Number.isFinite(was) && Number.isFinite(now) && now > was;
}

export const MASCOT_WAVE_MS = 4000;

// The snowman waves and shows its bubble for a while; once at a time.
export function waveMascot(doc, clock) {
  const mascot = doc.querySelector('.mascot');
  if (!mascot || mascot.hasAttribute('data-waving')) {
    return;
  }
  mascot.setAttribute('data-waving', 'true');
  clock.setTimeout(() => mascot.removeAttribute('data-waving'), MASCOT_WAVE_MS);
}

// The Jingle Bells chorus (public domain): [frequency in Hz, beats].
const E5 = 659.25;
const G5 = 783.99;
const C5 = 523.25;
const D5 = 587.33;
export const JINGLE_NOTES = [
  [E5, 1], [E5, 1], [E5, 2],
  [E5, 1], [E5, 1], [E5, 2],
  [E5, 1], [G5, 1], [C5, 1.5], [D5, 0.5], [E5, 4]
];
const BEAT_SECONDS = 0.2;

// Plays the chorus with the browser's own Web Audio: nothing is loaded.
// Answers its length in seconds, or 0 when there is no audio or it is
// refused; a jingle that cannot play is simply skipped.
export function playJingle(AudioContextClass) {
  if (typeof AudioContextClass !== 'function') {
    return 0;
  }
  try {
    const context = new AudioContextClass();
    context.resume?.(); // some browsers start a context paused, even on a tap
    const begin = context.currentTime + 0.05;
    let at = begin;
    for (const [frequency, beats] of JINGLE_NOTES) {
      const length = beats * BEAT_SECONDS;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(frequency, at);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.25, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + length * 0.9);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(at);
      oscillator.stop(at + length);
      at += length;
    }
    return at - begin;
  } catch {
    return 0;
  }
}

export const UNWRAP_MS = 1200;

// S6: with scripts on, the match waits behind a wrapped gift. Unwrapping
// lifts the lid, plays the jingle if ticked, then shows the match and moves
// focus to its heading. With reduced motion the match shows at once.
// options: { clock, reducedMotion, audio: { play } }.
export function wireUnwrap(doc, { clock, reducedMotion, audio }) {
  const unwrap = byTestId(doc, 'unwrap');
  const reveal = byTestId(doc, 'match-reveal');
  const button = unwrap && byTestId(unwrap, 'unwrap-button');
  if (!unwrap || !reveal || !button) {
    return;
  }
  const toggle = byTestId(unwrap, 'jingle-toggle');
  unwrap.hidden = false;
  reveal.hidden = true;
  button.addEventListener('click', () => {
    if (button.getAttribute('data-opening') === 'true') {
      return;
    }
    button.setAttribute('data-opening', 'true');
    if (toggle?.checked) {
      audio.play();
    }
    clock.setTimeout(() => {
      unwrap.hidden = true;
      reveal.hidden = false;
      reveal.setAttribute('data-revealed', 'true');
      reveal.querySelector('h1')?.focus();
    }, reducedMotion() ? 0 : UNWRAP_MS);
  });
}

export function startOrganizer(doc, net) {
  wireExpectations(doc, net);
  wireExpectations(doc, net, 'event-date-input', ['change', 'blur']);
  wireTakePart(doc, net);
  wireQuestions(doc, net);
  wireDeleteEvent(doc);
  wireDraw(doc);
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

// ---- Peeking elves (owner request 2026-12-24) ------------------------------

export const ELF_MIN_MS = 15000;
export const ELF_MAX_MS = 30000;
export const ELF_PEEK_MS = 2600; // matches the elf-peek animation in site.css
const ELF_TOP_GAP = 64; // keeps clear of the header and countdown band
const ELF_BOTTOM_GAP = 24;
const ELF_MIN_WIDTH = 120;

// A wait of 15 to 30 seconds from `random` (0 <= random() < 1).
export function elfDelay(random) {
  return ELF_MIN_MS + Math.floor(random() * (ELF_MAX_MS - ELF_MIN_MS));
}

// The striped edges whose top is on screen: the page's sections, or on a page
// with none (the create form) its question rows. Hidden rows have no size.
export function elfSpots(doc, viewportHeight) {
  const sections = [...doc.querySelectorAll('.page-section')];
  const candidates = sections.length > 0 ? sections : [...doc.querySelectorAll('.question-row')];
  return candidates.filter((el) => {
    const rect = el.getBoundingClientRect();
    return !el.hidden && rect.width >= ELF_MIN_WIDTH && rect.top >= ELF_TOP_GAP && rect.top <= viewportHeight - ELF_BOTTOM_GAP;
  });
}

// After each wait the elf moves onto a random edge on screen, peeks for
// ELF_PEEK_MS, then hides and waits again. A turn with no edge on screen, or
// with the tab hidden, is skipped. Nothing runs under reduced motion.
// options: { clock, random, reducedMotion, pageHidden, viewportHeight }.
export function wireElves(doc, { clock, random, reducedMotion, pageHidden, viewportHeight }) {
  const elf = byTestId(doc, 'elf');
  if (!elf || reducedMotion()) {
    return;
  }
  const wait = () => clock.setTimeout(peek, elfDelay(random));
  function peek() {
    const spots = pageHidden() ? [] : elfSpots(doc, viewportHeight());
    if (spots.length === 0) {
      wait();
      return;
    }
    const spot = spots[Math.floor(random() * spots.length)];
    spot.appendChild(elf);
    elf.style.left = `${8 + Math.floor(random() * 73)}%`;
    elf.hidden = false;
    elf.setAttribute('data-peeking', 'true');
    clock.setTimeout(() => {
      elf.hidden = true;
      elf.removeAttribute('data-peeking');
      wait();
    }, ELF_PEEK_MS);
  }
  wait();
}

// ---- Create event, S1 (host feedback 2026-12-24) ---------------------------

// "+ Add a question" shows while rows are hidden; each click reveals the next
// row and moves focus into it. Without scripts the first rows still work.
export function wireNewQuestions(doc) {
  const list = byTestId(doc, 'new-question-list');
  const add = byTestId(doc, 'new-question-add');
  if (!list || !add) {
    return;
  }
  const hiddenRows = () => [...list.querySelectorAll('[data-new-question-row]')].filter((row) => row.hidden);
  add.hidden = hiddenRows().length === 0;
  add.addEventListener('click', () => {
    const [next] = hiddenRows();
    if (!next) {
      return;
    }
    next.hidden = false;
    next.querySelector('input')?.focus();
    add.hidden = hiddenRows().length === 0;
  });
}

export function start(doc, nav, win) {
  // U5 revision 2, R-04: the live parts' server HTML, before any wiring.
  const liveBaseline = takeLiveBaseline(doc);
  const net = {
    fetchFn: (url, init) => win.fetch(url, init),
    reload: () => win.location.reload()
  };
  startOrganizer(doc, net);
  startEntry(doc, net);
  wireNewQuestions(doc);
  focusErrorSummary(doc);
  for (const form of doc.querySelectorAll('form')) {
    form.addEventListener('submit', handleSubmit);
  }
  wireCopyButtons(doc, nav.clipboard);
  const clock = {
    setTimeout: (fn, ms) => win.setTimeout(fn, ms),
    clearTimeout: (id) => win.clearTimeout(id)
  };
  wireUnwrap(doc, {
    clock,
    reducedMotion: () => win.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true,
    audio: { play: () => playJingle(win.AudioContext ?? win.webkitAudioContext) }
  });
  wireElves(doc, {
    clock,
    random: Math.random,
    reducedMotion: () => win.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true,
    pageHidden: () => doc.visibilityState === 'hidden',
    viewportHeight: () => win.innerHeight
  });
  win.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      restoreButtons(doc);
    }
  });
  if (liveBaseline) {
    wireLiveUpdate(doc, {
      ...net,
      parseHtml: (text) => new win.DOMParser().parseFromString(text, 'text/html'),
      path: () => win.location.pathname,
      abort: () => new win.AbortController(),
      clipboard: nav.clipboard
    }, clock, liveBaseline);
  }
}

if (typeof document !== 'undefined') {
  start(document, navigator, window);
}
