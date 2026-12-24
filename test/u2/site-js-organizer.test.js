// public/site.js organizer behaviour with a small fake document (BR6.3,
// W3-W6, NFR4.1, NFR10.4, NFR3.1). Like U1's site-js test, the fake holds
// only what the script uses; `fetch` and `reload` are passed in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startOrganizer, start } from '../../public/site.js';

// ---- A tiny DOM stand-in -------------------------------------------------
class FakeElement {
  constructor(tagName, attributes = {}, children = []) {
    this.tagName = tagName.toUpperCase();
    this.attributes = { ...attributes };
    this.children = [];
    this.parent = null;
    this.textContent = attributes.text ?? '';
    delete this.attributes.text;
    this.value = attributes.value ?? '';
    this.checked = 'checked' in attributes;
    this.hidden = 'hidden' in attributes;
    this.listeners = {};
    this.focused = false;
    this.open = false;
    for (const child of children) {
      this.appendChild(child);
    }
    if (this.tagName === 'TEMPLATE') {
      this.content = { firstElementChild: this.children[0] };
      this.children = [];
    }
  }

  getAttribute(name) {
    return name in this.attributes ? this.attributes[name] : null;
  }

  setAttribute(name, value) {
    this.attributes[name] = String(value);
  }

  removeAttribute(name) {
    delete this.attributes[name];
  }

  hasAttribute(name) {
    return name in this.attributes;
  }

  matches(selector) {
    const attribute = selector.match(/^\[([\w-]+)(?:="([^"]*)")?\]$/);
    if (attribute) {
      return attribute[2] === undefined ? this.hasAttribute(attribute[1]) : this.getAttribute(attribute[1]) === attribute[2];
    }
    if (selector.startsWith('.')) {
      return (this.getAttribute('class') ?? '').split(' ').includes(selector.slice(1));
    }
    return this.tagName === selector.toUpperCase();
  }

  querySelectorAll(selector) {
    const found = [];
    const walk = (node) => {
      for (const child of node.children) {
        if (child.matches(selector)) {
          found.push(child);
        }
        walk(child);
      }
    };
    walk(this);
    return found;
  }

  querySelector(selector) {
    return this.querySelectorAll(selector)[0] ?? null;
  }

  closest(selector) {
    let node = this;
    while (node && !node.matches(selector)) {
      node = node.parent;
    }
    return node;
  }

  appendChild(child) {
    child.parent = this;
    this.children.push(child);
    return child;
  }

  remove() {
    if (this.parent) {
      this.parent.children = this.parent.children.filter((child) => child !== this);
      this.parent = null;
    }
  }

  cloneNode() {
    const copy = new FakeElement(this.tagName, { ...this.attributes }, this.children.map((child) => child.cloneNode(true)));
    copy.value = this.value;
    copy.textContent = this.textContent;
    copy.hidden = this.hidden;
    return copy;
  }

  addEventListener(type, listener) {
    (this.listeners[type] ??= []).push(listener);
  }

  focus() {
    focusLog.push(this);
    this.focused = true;
  }

  showModal() {
    this.open = true;
  }

  close() {
    this.open = false;
  }
}

let focusLog = [];
const el = (tag, attributes, children) => new FakeElement(tag, attributes, children);
const byTestId = (root, id) => root.querySelector(`[data-testid="${id}"]`);

function fire(target, type) {
  const event = { type, target, currentTarget: target, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } };
  for (const listener of target.listeners[type] ?? []) {
    listener(event);
  }
  return event;
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

// A question row shaped like the server's (src/pages/organizer.js).
function questionRow(question) {
  const attributes = { class: 'question-row', 'data-save-scope': '', 'data-testid': 'question-row' };
  if (question) {
    attributes['data-question-id'] = question.id;
    attributes['data-answered'] = question.answered ? 'true' : 'false';
  }
  return el('li', attributes, [
    el('span', { class: 'question-number', text: question ? String(question.number) : '' }),
    el('label', { class: 'visually-hidden question-text-label' }),
    el('input', { class: 'question-text', value: question?.text ?? '', 'data-testid': 'question-text-input' }),
    el('label', { class: 'visually-hidden question-required-label' }),
    el('select', { class: 'question-required', value: question && !question.required ? 'optional' : 'required', 'data-testid': 'question-required-select' }),
    el('button', { 'data-testid': 'question-delete-button', text: 'Delete' }),
    el('span', { class: 'save-status', 'aria-live': 'polite', 'data-save-status': '', 'data-testid': 'question-save-status' })
  ]);
}

function dialog(prefix, withText = true) {
  return el('dialog', { 'data-testid': `${prefix}-dialog` }, [
    ...(withText ? [el('p', { 'data-testid': `${prefix}-dialog-text` })] : []),
    el('button', { 'data-testid': `${prefix}-cancel`, text: 'Cancel' }),
    el('button', { 'data-testid': `${prefix}-confirm`, text: 'Confirm' })
  ]);
}

// The organizer page: expectations, two stored questions, take part (joined
// or not) and After the party.
function organizerDocument({ joined = false, takingPart = true, questions } = {}) {
  const rows = (questions ?? [
    { id: 'q1', text: 'Hobbies?', required: true, answered: true, number: 1 },
    { id: 'q2', text: 'Allergies?', required: false, answered: false, number: 2 }
  ]).map(questionRow);
  return el('body', {}, [
    el('div', { class: 'save-field', 'data-save-scope': '' }, [
      el('textarea', { value: 'Spend about $25.', 'data-save-url': '/o/S/expectations', 'data-testid': 'gift-expectations-input' }),
      el('span', { 'aria-live': 'polite', 'data-save-status': '', 'data-testid': 'expectations-save-status' })
    ]),
    el('fieldset', { 'data-save-scope': '', 'data-save-url': '/o/S/take-part', 'data-joined': String(joined), 'data-testid': 'take-part' }, [
      el('input', { type: 'radio', value: 'yes', 'data-testid': 'take-part-yes', ...(takingPart ? { checked: '' } : {}) }),
      el('input', { type: 'radio', value: 'no', 'data-testid': 'take-part-no', ...(takingPart ? {} : { checked: '' }) }),
      el('span', { 'data-testid': 'take-part-status-text', text: joined ? 'You have joined.' : '' }),
      el('a', { 'data-testid': 'organizer-join-link', hidden: '' }),
      el('span', { 'aria-live': 'polite', 'data-save-status': '', 'data-testid': 'take-part-save-status' })
    ]),
    dialog('stop-taking-part', false),
    el('section', {}, [
      el('ol', { 'data-questions-url': '/o/S/questions', 'data-testid': 'question-list' }, rows),
      el('template', { 'data-testid': 'question-row-template' }, [questionRow(null)]),
      el('button', { 'data-testid': 'add-question-button', text: '+ Add a question' }),
      el('p', { 'data-testid': 'question-limit', hidden: '' }),
      el('span', { 'data-testid': 'question-count', text: `${rows.length} of 20` }),
      dialog('delete-question')
    ]),
    el('a', { href: '/o/S/delete', 'data-testid': 'delete-event-button' }),
    el('dialog', { 'data-testid': 'delete-event-dialog' }, [el('button', { 'data-testid': 'delete-event-dialog-cancel' })])
  ]);
}

// A fetch stand-in: `respond(url, init)` answers { status, data } or a
// promise of one; a thrown error is a network failure.
function fakeFetch(respond = () => ({ status: 200, data: {} })) {
  const calls = [];
  const fetchFn = async (url, init) => {
    calls.push({ url, method: init.method, body: init.body === undefined ? undefined : JSON.parse(init.body), headers: init.headers });
    const { status, data } = await respond(url, init);
    return { status, json: async () => data };
  };
  return { fetchFn, calls };
}

function setUp(options = {}, respond) {
  focusLog = [];
  const doc = organizerDocument(options);
  const network = fakeFetch(respond);
  const reloads = [];
  startOrganizer(doc, { fetchFn: network.fetchFn, reload: () => reloads.push('reload') });
  return { doc, calls: network.calls, reloads };
}

// ---- Gift expectations (W3, BR6.3) ---------------------------------------
test('leaving the expectations shows "Saving…" then "Saved ✓" in the section\'s polite live region (BR6.3, NFR4.1)', async () => {
  let release;
  const { doc, calls } = setUp({}, () => new Promise((resolve) => { release = () => resolve({ status: 200, data: { value: 'Spend about $30.' } }); }));
  const field = byTestId(doc, 'gift-expectations-input');
  const status = byTestId(doc, 'expectations-save-status');
  field.value = 'Spend about $30.';
  fire(field, 'blur');
  assert.equal(status.textContent, 'Saving…');
  assert.equal(status.getAttribute('aria-live'), 'polite');
  await settle();
  release();
  await settle();
  assert.equal(status.textContent, 'Saved ✓');
  assert.deepEqual(calls, [{ url: '/o/S/expectations', method: 'PATCH', body: { value: 'Spend about $30.' }, headers: { 'content-type': 'application/json' } }]);
});

// Found in the owner's by-hand check (2026-12-23): S1 Create event has a
// gift-expectations field with the same testid but no save address. Leaving
// it sent PATCH /null, got 404 and reloaded the page, wiping the form.
test('the create page\'s gift-expectations field is not auto-saved, so leaving it never reloads the form (US1.1, BR5.3)', async () => {
  const field = el('textarea', { 'data-testid': 'gift-expectations-input' });
  const doc = el('body', {}, [el('form', { 'data-testid': 'create-event-form' }, [field])]);
  const network = fakeFetch(() => ({ status: 404, data: null }));
  const reloads = [];
  startOrganizer(doc, { fetchFn: network.fetchFn, reload: () => reloads.push('reload') });
  field.value = 'About $20';
  fire(field, 'blur');
  await settle();
  assert.deepEqual(network.calls, []);
  assert.deepEqual(reloads, []);
});

test('an unchanged value sends nothing (performance-design.md)', async () => {
  const { doc, calls } = setUp();
  fire(byTestId(doc, 'gift-expectations-input'), 'blur');
  await settle();
  assert.deepEqual(calls, []);
});

test('a refusal shows the message and keeps the typed text (BR1.2, BR6.3)', async () => {
  const message = 'Not saved: gift expectations can be up to 2,000 characters.';
  const { doc } = setUp({}, () => ({ status: 400, data: { error: 'invalid', fields: [{ field: 'value', message }] } }));
  const field = byTestId(doc, 'gift-expectations-input');
  field.value = 'x'.repeat(2001);
  fire(field, 'blur');
  await settle();
  const status = byTestId(doc, 'expectations-save-status');
  assert.equal(status.textContent, message);
  assert.equal(status.getAttribute('data-state'), 'error');
  assert.equal(field.value, 'x'.repeat(2001));
});

test('a drawn refusal or a not-found reloads the page into its current state (BR6.1, BR6.3)', async () => {
  const drawn = setUp({}, () => ({ status: 409, data: { error: 'not-allowed', reason: 'drawn', message: 'The draw has started. Everything is locked.' } }));
  byTestId(drawn.doc, 'gift-expectations-input').value = 'Changed';
  fire(byTestId(drawn.doc, 'gift-expectations-input'), 'blur');
  await settle();
  assert.deepEqual(drawn.reloads, ['reload']);
  const gone = setUp({}, () => ({ status: 404, data: { error: 'not-found' } }));
  byTestId(gone.doc, 'gift-expectations-input').value = 'Changed';
  fire(byTestId(gone.doc, 'gift-expectations-input'), 'blur');
  await settle();
  assert.deepEqual(gone.reloads, ['reload']);
});

test('a network failure shows "Not saved: something went wrong. Try again." and keeps the text (BR6.3)', async () => {
  const { doc } = setUp({}, () => {
    throw new TypeError('Failed to fetch');
  });
  const field = byTestId(doc, 'gift-expectations-input');
  field.value = 'Changed';
  fire(field, 'blur');
  await settle();
  assert.equal(byTestId(doc, 'expectations-save-status').textContent, 'Not saved: something went wrong. Try again.');
  assert.equal(field.value, 'Changed');
});

// ---- Question editor (W4) -------------------------------------------------
test('"+ Add a question" adds a row from the template and moves focus to its field (C-03, NFR4.1)', () => {
  const { doc, calls } = setUp();
  fire(byTestId(doc, 'add-question-button'), 'click');
  const rows = byTestId(doc, 'question-list').querySelectorAll('[data-testid="question-row"]');
  assert.equal(rows.length, 3);
  const input = byTestId(rows[2], 'question-text-input');
  assert.equal(input.focused, true);
  assert.equal(rows[2].getAttribute('data-question-id'), null);
  const id = input.getAttribute('id');
  assert.ok(id, 'the new field has an id');
  assert.equal(rows[2].querySelector('.question-text-label').getAttribute('for'), id, 'its label points at it');
  assert.equal(rows[2].querySelector('.question-number').textContent, '3');
  assert.deepEqual(calls, []);
});

test('an empty new row is removed on leaving, with no request (BR2.1)', async () => {
  const { doc, calls } = setUp();
  fire(byTestId(doc, 'add-question-button'), 'click');
  const rows = byTestId(doc, 'question-list').querySelectorAll('[data-testid="question-row"]');
  const input = byTestId(rows[2], 'question-text-input');
  input.value = '   ';
  fire(input, 'blur');
  await settle();
  assert.equal(byTestId(doc, 'question-list').querySelectorAll('[data-testid="question-row"]').length, 2);
  assert.deepEqual(calls, []);
});

test('a new row is added once; a change while the add is in flight is queued and sent as one edit after the id arrives (NFR10.4)', async () => {
  let releaseAdd;
  const { doc, calls } = setUp({}, (url, init) => {
    if (init.method === 'POST') {
      return new Promise((resolve) => {
        releaseAdd = () => resolve({ status: 201, data: { questionId: 'q-new', text: 'Colour?', required: true, position: 3 } });
      });
    }
    return { status: 200, data: { questionId: 'q-new', text: 'Colour?', required: false, position: 3 } };
  });
  fire(byTestId(doc, 'add-question-button'), 'click');
  const row = byTestId(doc, 'question-list').querySelectorAll('[data-testid="question-row"]')[2];
  const input = byTestId(row, 'question-text-input');
  const select = byTestId(row, 'question-required-select');
  input.value = 'Colour?';
  fire(input, 'blur');
  fire(input, 'blur'); // a double blur adds nothing more
  select.value = 'optional';
  fire(select, 'change');
  await settle();
  assert.equal(calls.length, 1, 'one save in flight per row');
  releaseAdd();
  await settle();
  await settle();
  assert.deepEqual(calls.map((call) => [call.method, call.url, call.body]), [
    ['POST', '/o/S/questions', { text: 'Colour?', required: true }],
    ['PATCH', '/o/S/questions/q-new', { required: false }]
  ]);
  assert.equal(row.getAttribute('data-question-id'), 'q-new');
  assert.equal(byTestId(doc, 'question-count').textContent, '3 of 20');
});

test('a refused add keeps the text and the next blur tries the add again (W4 Add)', async () => {
  let answer = { status: 400, data: { error: 'invalid', fields: [{ field: 'text', message: 'Not saved: questions can be up to 200 characters.' }] } };
  const { doc, calls } = setUp({}, () => answer);
  fire(byTestId(doc, 'add-question-button'), 'click');
  const row = byTestId(doc, 'question-list').querySelectorAll('[data-testid="question-row"]')[2];
  const input = byTestId(row, 'question-text-input');
  input.value = 'q'.repeat(201);
  fire(input, 'blur');
  await settle();
  assert.equal(byTestId(row, 'question-save-status').textContent, 'Not saved: questions can be up to 200 characters.');
  assert.equal(input.value, 'q'.repeat(201));
  answer = { status: 201, data: { questionId: 'q3', text: 'Short?', required: true, position: 3 } };
  input.value = 'Short?';
  fire(input, 'blur');
  await settle();
  assert.deepEqual(calls.map((call) => call.method), ['POST', 'POST']);
  assert.equal(row.getAttribute('data-question-id'), 'q3');
});

test('editing a stored question sends only what changed; the Required/Optional choice saves on change (BR2.2)', async () => {
  const { doc, calls } = setUp({}, () => ({ status: 200, data: {} }));
  const row = byTestId(doc, 'question-list').querySelectorAll('[data-testid="question-row"]')[0];
  const input = byTestId(row, 'question-text-input');
  fire(input, 'blur');
  await settle();
  assert.deepEqual(calls, [], 'unchanged wording sends nothing');
  input.value = 'Your hobbies?';
  fire(input, 'blur');
  await settle();
  const select = byTestId(row, 'question-required-select');
  select.value = 'optional';
  fire(select, 'change');
  await settle();
  assert.deepEqual(calls.map((call) => [call.method, call.url, call.body]), [
    ['PATCH', '/o/S/questions/q1', { text: 'Your hobbies?' }],
    ['PATCH', '/o/S/questions/q1', { required: false }]
  ]);
  assert.equal(byTestId(row, 'question-save-status').textContent, 'Saved ✓');
});

test('Delete opens C-04 with the wording as text and the answers sentence only when answered (BR2.3, NFR3.1)', () => {
  const { doc } = setUp({ questions: [
    { id: 'q1', text: "<b>x</b><script>alert(1)</script>", required: true, answered: true, number: 1 },
    { id: 'q2', text: 'Allergies?', required: false, answered: false, number: 2 }
  ] });
  const rows = byTestId(doc, 'question-list').querySelectorAll('[data-testid="question-row"]');
  const dialogEl = byTestId(doc, 'delete-question-dialog');
  const text = byTestId(doc, 'delete-question-dialog-text');
  fire(byTestId(rows[0], 'question-delete-button'), 'click');
  assert.equal(dialogEl.open, true);
  assert.equal(text.textContent, "'<b>x</b><script>alert(1)</script>' and every guest's answer to it will be removed. This can't be undone.");
  fire(byTestId(doc, 'delete-question-cancel'), 'click');
  fire(byTestId(rows[1], 'question-delete-button'), 'click');
  assert.equal(text.textContent, "'Allergies?' will be removed.");
});

test('Cancel closes the dialog, changes nothing, sends nothing and returns focus to the Delete button (AC1.5.3, NFR4.1)', async () => {
  const { doc, calls } = setUp();
  const row = byTestId(doc, 'question-list').querySelectorAll('[data-testid="question-row"]')[0];
  const button = byTestId(row, 'question-delete-button');
  fire(button, 'click');
  fire(byTestId(doc, 'delete-question-cancel'), 'click');
  await settle();
  assert.equal(byTestId(doc, 'delete-question-dialog').open, false);
  assert.equal(byTestId(doc, 'question-list').querySelectorAll('[data-testid="question-row"]').length, 2);
  assert.deepEqual(calls, []);
  assert.equal(focusLog.at(-1), button);
});

test('confirming the delete sends DELETE, removes the row, renumbers and updates the count (BR2.3)', async () => {
  const { doc, calls } = setUp({}, () => ({ status: 204 }));
  const rows = byTestId(doc, 'question-list').querySelectorAll('[data-testid="question-row"]');
  fire(byTestId(rows[0], 'question-delete-button'), 'click');
  fire(byTestId(doc, 'delete-question-confirm'), 'click');
  await settle();
  assert.deepEqual(calls.map((call) => [call.method, call.url]), [['DELETE', '/o/S/questions/q1']]);
  const left = byTestId(doc, 'question-list').querySelectorAll('[data-testid="question-row"]');
  assert.deepEqual(left.map((row) => row.getAttribute('data-question-id')), ['q2']);
  assert.equal(left[0].querySelector('.question-number').textContent, '1');
  assert.equal(byTestId(doc, 'question-count').textContent, '1 of 20');
  assert.equal(byTestId(doc, 'delete-question-dialog').open, false);
  assert.equal(focusLog.at(-1), byTestId(doc, 'add-question-button'), 'focus goes to Add a question when the row is gone');
});

test('reaching 20 questions hides "+ Add a question" and shows the limit line (AC1.5.5)', async () => {
  const questions = Array.from({ length: 19 }, (_, index) => ({ id: `q${index}`, text: `Q${index}?`, required: false, answered: false, number: index + 1 }));
  const { doc } = setUp({ questions }, () => ({ status: 201, data: { questionId: 'q20', text: 'Last?', required: true, position: 20 } }));
  fire(byTestId(doc, 'add-question-button'), 'click');
  const row = byTestId(doc, 'question-list').querySelectorAll('[data-testid="question-row"]')[19];
  byTestId(row, 'question-text-input').value = 'Last?';
  fire(byTestId(row, 'question-text-input'), 'blur');
  await settle();
  assert.equal(byTestId(doc, 'add-question-button').hidden, true);
  assert.equal(byTestId(doc, 'question-limit').hidden, false);
  assert.equal(byTestId(doc, 'question-count').textContent, '20 of 20');
});

// ---- Take part (W5) -------------------------------------------------------
test('choosing Yes saves at once and the status line follows the answer (BR4.1, BR4.3)', async () => {
  const { doc, calls } = setUp({ takingPart: false }, () => ({ status: 200, data: { takingPart: true, joined: false } }));
  const yes = byTestId(doc, 'take-part-yes');
  yes.checked = true;
  fire(yes, 'change');
  await settle();
  assert.deepEqual(calls.map((call) => [call.method, call.url, call.body]), [['PUT', '/o/S/take-part', { takingPart: true }]]);
  assert.equal(byTestId(doc, 'take-part-status-text').textContent, "You haven't joined yet.");
  assert.equal(byTestId(doc, 'organizer-join-link').hidden, false);
  assert.equal(byTestId(doc, 'take-part-save-status').textContent, 'Saved ✓');
});

test('choosing No after joining opens "Stop taking part?"; Cancel puts the radio back to Yes and sends nothing (C-04, BR4.1)', async () => {
  const { doc, calls } = setUp({ joined: true });
  const no = byTestId(doc, 'take-part-no');
  const yes = byTestId(doc, 'take-part-yes');
  yes.checked = false;
  no.checked = true;
  fire(no, 'change');
  assert.equal(byTestId(doc, 'stop-taking-part-dialog').open, true);
  fire(byTestId(doc, 'stop-taking-part-cancel'), 'click');
  await settle();
  assert.equal(yes.checked, true);
  assert.equal(no.checked, false);
  assert.deepEqual(calls, []);
  assert.equal(byTestId(doc, 'stop-taking-part-dialog').open, false);
  assert.equal(focusLog.at(-1), yes);
});

test('confirming Stop taking part sends No and the status line empties (BR4.1)', async () => {
  const { doc, calls } = setUp({ joined: true }, () => ({ status: 200, data: { takingPart: false, joined: false } }));
  const no = byTestId(doc, 'take-part-no');
  no.checked = true;
  fire(no, 'change');
  fire(byTestId(doc, 'stop-taking-part-confirm'), 'click');
  await settle();
  assert.deepEqual(calls.map((call) => call.body), [{ takingPart: false }]);
  assert.equal(byTestId(doc, 'take-part-status-text').textContent, '');
  assert.equal(byTestId(doc, 'take-part').getAttribute('data-joined'), 'false');
});

// ---- Delete event (W6) ----------------------------------------------------
test('Delete event opens its dialog instead of following the link; Cancel returns focus to it (AC6.3.2, NFR4.1)', () => {
  const { doc, calls } = setUp();
  const link = byTestId(doc, 'delete-event-button');
  const click = fire(link, 'click');
  assert.equal(click.defaultPrevented, true);
  assert.equal(byTestId(doc, 'delete-event-dialog').open, true);
  fire(byTestId(doc, 'delete-event-dialog-cancel'), 'click');
  assert.equal(byTestId(doc, 'delete-event-dialog').open, false);
  assert.equal(focusLog.at(-1), link);
  assert.deepEqual(calls, []);
});

test('closing a dialog with Escape counts as Cancel (NFR4.1)', () => {
  const { doc } = setUp({ joined: true });
  const no = byTestId(doc, 'take-part-no');
  no.checked = true;
  byTestId(doc, 'take-part-yes').checked = false;
  fire(no, 'change');
  const dialogEl = byTestId(doc, 'stop-taking-part-dialog');
  dialogEl.open = false; // the browser closes it on Escape, then fires "close"
  fire(dialogEl, 'close');
  assert.equal(byTestId(doc, 'take-part-yes').checked, true);
});

test('start() wires the organizer page only when it is there, using the window\'s fetch', async () => {
  focusLog = [];
  const doc = organizerDocument();
  const calls = [];
  const win = { addEventListener() {}, fetch: async (url, init) => { calls.push([init.method, url]); return { status: 200, json: async () => ({ value: 'x' }) }; }, location: { reload() {} } };
  start(doc, {}, win);
  const field = byTestId(doc, 'gift-expectations-input');
  field.value = 'x';
  fire(field, 'blur');
  await settle();
  assert.deepEqual(calls, [['PATCH', '/o/S/expectations']]);
  assert.doesNotThrow(() => start(el('body'), {}, win), 'a page without the organizer sections is fine');
});

// ---- Party date (owner request 2026-12-24) -------------------------------
test('picking a party date saves it at once, and an unchanged date is not sent again', async () => {
  const doc = el('body', {}, [
    el('div', { class: 'save-field', 'data-save-scope': '' }, [
      el('input', { type: 'date', value: '', 'data-save-url': '/o/S/date', 'data-testid': 'event-date-input' }),
      el('span', { 'aria-live': 'polite', 'data-save-status': '', 'data-testid': 'date-save-status' })
    ])
  ]);
  const network = fakeFetch(() => ({ status: 200, data: { value: '2026-12-20' } }));
  startOrganizer(doc, { fetchFn: network.fetchFn, reload: () => {} });
  const field = byTestId(doc, 'event-date-input');
  field.value = '2026-12-20';
  fire(field, 'change');
  await settle();
  await settle();
  assert.equal(byTestId(doc, 'date-save-status').textContent, 'Saved ✓');
  fire(field, 'blur');
  await settle();
  assert.deepEqual(network.calls, [{ url: '/o/S/date', method: 'PATCH', body: { value: '2026-12-20' }, headers: { 'content-type': 'application/json' } }]);
});
