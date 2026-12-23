// public/site.js on S5 with a small fake document (US3.1, US3.2; BR2.1,
// BR2.5, BR3.1, NFR3.1, NFR4.1). Like U2's organizer test, the fake holds
// only what the script uses; `fetch` and `reload` are passed in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startEntry, start } from '../../public/site.js';

// ---- A tiny DOM stand-in (as in test/u2/site-js-organizer.test.js) --------
let focusLog = [];
class FakeElement {
  constructor(tagName, attributes = {}, children = []) {
    this.tagName = tagName.toUpperCase();
    this.attributes = { ...attributes };
    this.children = [];
    this.parent = null;
    this.textContent = attributes.text ?? '';
    delete this.attributes.text;
    this.value = attributes.value ?? '';
    this.hidden = 'hidden' in attributes;
    this.listeners = {};
    this.open = false;
    this.submitted = 0;
    for (const child of children) {
      child.parent = this;
      this.children.push(child);
    }
  }

  getAttribute(name) {
    return name in this.attributes ? this.attributes[name] : null;
  }

  setAttribute(name, value) {
    this.attributes[name] = String(value);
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

  addEventListener(type, listener) {
    (this.listeners[type] ??= []).push(listener);
  }

  focus() {
    focusLog.push(this);
  }

  showModal() {
    this.open = true;
  }

  close() {
    this.open = false;
  }

  submit() {
    this.submitted += 1;
  }
}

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
const XSS = '<b>x</b><script>alert(1)</script>';

// One field shaped like the server's (src/pages/entry-edit.js).
function field(tag, name, testId, value, needs = false) {
  return el('div', { class: 'form-field', 'data-save-scope': '' }, [
    el('label', { text: name }),
    el(tag, { value, 'data-save-url': `/p/S/fields/${name}`, 'data-testid': `entry-${testId}-input` }),
    el('p', { class: 'save-line' }, [
      el('span', { class: 'save-status', role: 'status', 'aria-live': 'polite', 'data-save-status': '', 'data-testid': `entry-${testId}-status`, text: needs ? 'Needs an answer' : '' })
    ])
  ]);
}

// S5: three fields, "Save changes", and the withdraw link and dialog.
function entryDocument() {
  return el('body', {}, [
    el('form', { 'data-testid': 'entry-form' }, [
      field('input', 'name', 'name', 'Ana'),
      field('input', 'email', 'email', 'ana@example.com'),
      field('textarea', 'answer-q1', 'answer', '', true),
      el('div', { class: 'form-actions', 'data-testid': 'save-changes-actions' }, [el('button', { 'data-testid': 'save-changes-button', text: 'Save changes' })])
    ]),
    el('a', { href: '/p/S/withdraw', 'data-testid': 'withdraw-button', text: 'Withdraw from event' }),
    el('dialog', { 'data-event-name': XSS, 'data-testid': 'withdraw-dialog' }, [
      el('h2', { 'data-testid': 'withdraw-dialog-title' }),
      el('form', { 'data-testid': 'withdraw-dialog-form' }, [
        el('button', { 'data-testid': 'withdraw-dialog-cancel', text: 'Cancel' }),
        el('button', { 'data-testid': 'withdraw-dialog-confirm', text: 'Withdraw' })
      ])
    ])
  ]);
}

function fakeFetch(respond = () => ({ status: 200, data: {} })) {
  const calls = [];
  const fetchFn = async (url, init) => {
    calls.push({ url, method: init.method, body: init.body === undefined ? undefined : JSON.parse(init.body) });
    const { status, data } = await respond(url, init);
    return { status, json: async () => data };
  };
  return { fetchFn, calls };
}

function setUp(respond) {
  focusLog = [];
  const doc = entryDocument();
  const network = fakeFetch(respond);
  const reloads = [];
  startEntry(doc, { fetchFn: network.fetchFn, reload: () => reloads.push('reload') });
  return { doc, calls: network.calls, reloads };
}

const leave = (doc, testId, value) => {
  const input = byTestId(doc, testId);
  input.value = value;
  fire(input, 'blur');
  return input;
};

// ---- Autosave (W3, BR2.1, BR2.4) -------------------------------------------
test('with scripts on, "Save changes" is hidden (BR2.4)', () => {
  const { doc } = setUp();
  assert.equal(byTestId(doc, 'save-changes-actions').hidden, true);
});

test('leaving a changed field shows "Saving…" then "Saved ✓" in that field\'s polite live region (BR2.1, NFR4.1)', async () => {
  let release;
  const { doc, calls } = setUp(() => new Promise((resolve) => { release = () => resolve({ status: 200, data: { value: 'Ana A.' } }); }));
  leave(doc, 'entry-name-input', 'Ana A.');
  const status = byTestId(doc, 'entry-name-status');
  assert.equal(status.textContent, 'Saving…');
  assert.equal(status.getAttribute('aria-live'), 'polite');
  await settle();
  release();
  await settle();
  assert.equal(status.textContent, 'Saved ✓');
  assert.equal(byTestId(doc, 'entry-email-status').textContent, '', 'other fields untouched');
  assert.deepEqual(calls, [{ url: '/p/S/fields/name', method: 'PATCH', body: { value: 'Ana A.' } }]);
});

test('the stored value from the answer is put back with .value; "Needs an answer" gives way to "Saved ✓"', async () => {
  const { doc } = setUp(() => ({ status: 200, data: { value: 'Pottery' } }));
  const input = leave(doc, 'entry-answer-input', '  Pottery  ');
  await settle();
  assert.equal(input.value, 'Pottery');
  assert.equal(byTestId(doc, 'entry-answer-status').textContent, 'Saved ✓');
});

test('an unchanged field sends nothing (performance-design.md)', async () => {
  const { doc, calls } = setUp();
  leave(doc, 'entry-name-input', 'Ana');
  await settle();
  assert.deepEqual(calls, []);
});

test('a refusal shows "Not saved: …" and keeps the typed text (BR2.2, BR2.3)', async () => {
  const invalid = setUp(() => ({ status: 400, data: { error: 'invalid', fields: [{ field: 'email', message: 'Not saved: Enter an email like name@example.com.' }] } }));
  const input = leave(invalid.doc, 'entry-email-input', 'ana-at-example');
  await settle();
  const status = byTestId(invalid.doc, 'entry-email-status');
  assert.equal(status.textContent, 'Not saved: Enter an email like name@example.com.');
  assert.equal(status.getAttribute('data-state'), 'error');
  assert.equal(input.value, 'ana-at-example');
  const taken = setUp(() => ({ status: 409, data: { error: 'not-allowed', reason: 'email-taken', message: 'Not saved: This email has already joined.' } }));
  leave(taken.doc, 'entry-email-input', 'ben@example.com');
  await settle();
  assert.equal(byTestId(taken.doc, 'entry-email-status').textContent, 'Not saved: This email has already joined.');
  assert.deepEqual(taken.reloads, []);
});

test('a drawn refusal or a not-found reloads the page into S6 or S7b (BR2.5, BR3.3)', async () => {
  const drawn = setUp(() => ({ status: 409, data: { error: 'not-allowed', reason: 'drawn', message: 'Not saved: The draw has started. Everything is locked.' } }));
  leave(drawn.doc, 'entry-name-input', 'Changed');
  await settle();
  assert.deepEqual(drawn.reloads, ['reload']);
  const gone = setUp(() => ({ status: 404, data: { error: 'not-found' } }));
  leave(gone.doc, 'entry-name-input', 'Changed');
  await settle();
  assert.deepEqual(gone.reloads, ['reload']);
});

test('a network failure shows "Not saved: something went wrong. Try again." and keeps the text', async () => {
  const { doc } = setUp(() => {
    throw new TypeError('Failed to fetch');
  });
  const input = leave(doc, 'entry-name-input', 'Changed');
  await settle();
  assert.equal(byTestId(doc, 'entry-name-status').textContent, 'Not saved: something went wrong. Try again.');
  assert.equal(input.value, 'Changed');
});

test('one save per field in flight; a change made meanwhile is sent after it (NFR10.4)', async () => {
  let release;
  const { doc, calls } = setUp((url, init) => {
    const { value } = JSON.parse(init.body);
    if (value === 'First') {
      return new Promise((resolve) => { release = () => resolve({ status: 200, data: { value } }); });
    }
    return { status: 200, data: { value } };
  });
  leave(doc, 'entry-name-input', 'First');
  leave(doc, 'entry-name-input', 'Second');
  await settle();
  assert.equal(calls.length, 1);
  release();
  await settle();
  await settle();
  assert.deepEqual(calls.map((call) => call.body.value), ['First', 'Second']);
  assert.equal(byTestId(doc, 'entry-name-input').value, 'Second');
});

// ---- Withdraw (W5, BR3.1, C-04) --------------------------------------------
test('"Withdraw from event" opens C-04 with the event name set as text and Cancel focused first (BR3.1, NFR3.1, NFR4.1)', () => {
  const { doc } = setUp();
  const click = fire(byTestId(doc, 'withdraw-button'), 'click');
  assert.equal(click.defaultPrevented, true, 'the confirmation page is not opened');
  assert.equal(byTestId(doc, 'withdraw-dialog').open, true);
  assert.equal(byTestId(doc, 'withdraw-dialog-title').textContent, `Withdraw from ${XSS}?`);
  assert.equal(focusLog.at(-1), byTestId(doc, 'withdraw-dialog-cancel'));
});

test('Cancel or Escape sends nothing, submits nothing and returns focus to the button (AC3.2.2, NFR4.1)', () => {
  const { doc, calls } = setUp();
  const button = byTestId(doc, 'withdraw-button');
  const dialogEl = byTestId(doc, 'withdraw-dialog');
  fire(button, 'click');
  fire(byTestId(doc, 'withdraw-dialog-cancel'), 'click');
  assert.equal(dialogEl.open, false);
  assert.equal(focusLog.at(-1), button);
  fire(button, 'click');
  dialogEl.open = false; // the browser closes it on Escape, then fires "close"
  fire(dialogEl, 'close');
  assert.equal(focusLog.at(-1), button);
  assert.equal(byTestId(doc, 'withdraw-dialog-form').submitted, 0);
  assert.deepEqual(calls, []);
});

test('Withdraw submits the dialog\'s form (BR3.1)', () => {
  const { doc } = setUp();
  fire(byTestId(doc, 'withdraw-button'), 'click');
  fire(byTestId(doc, 'withdraw-dialog-confirm'), 'click');
  assert.equal(byTestId(doc, 'withdraw-dialog-form').submitted, 1);
  assert.equal(byTestId(doc, 'withdraw-dialog').open, false);
});

test('start() wires S5 when it is there, using the window\'s fetch; other pages are fine', async () => {
  focusLog = [];
  const doc = entryDocument();
  const calls = [];
  const win = { addEventListener() {}, fetch: async (url, init) => { calls.push([init.method, url]); return { status: 200, json: async () => ({ value: 'x' }) }; }, location: { reload() {} } };
  start(doc, {}, win);
  leave(doc, 'entry-name-input', 'x');
  await settle();
  assert.deepEqual(calls, [['PATCH', '/p/S/fields/name']]);
  assert.equal(byTestId(doc, 'save-changes-actions').hidden, true);
  assert.doesNotThrow(() => start(el('body'), {}, win));
});
