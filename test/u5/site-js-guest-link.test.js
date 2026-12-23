// public/site.js "Lost a link?" behaviour with a small fake document, as
// U2-U4 built it (BR1.3, NFR4.1, NFR3.1; performance-design.md "Page
// script"; R-06 of the NFR design review). The fake holds only what the
// script uses.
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
    this.hidden = 'hidden' in attributes;
    this.disabled = 'disabled' in attributes;
    this.listeners = {};
    this.open = false;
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

  // The script must never write markup (NFR3.1).
  set innerHTML(value) {
    throw new Error(`innerHTML was set to ${value}`);
  }
}

let focusLog = [];
const el = (tag, attributes, children) => new FakeElement(tag, attributes, children);
const byTestId = (root, id) => root.querySelector(`[data-testid="${id}"]`);

// Runs every listener and waits for the async ones.
async function fire(target, type) {
  const event = { type, target, currentTarget: target, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } };
  await Promise.all((target.listeners[type] ?? []).map((listener) => listener(event)));
  return event;
}

// S2 "Lost a link?" as src/pages/organizer.js builds it.
function lostLinkDocument(guestId = 'g1') {
  return el('body', {}, [
    el('section', { 'data-testid': 'lost-link-section' }, [
      el('p', { role: 'alert', 'data-testid': 'guest-link-message' }),
      el('form', { method: 'get', action: '/o/S/link', 'data-lookup-url': '/o/S/guests', 'data-testid': 'lost-link-form' }, [
        el('div', { class: 'lost-link-row' }, [
          el('select', { id: 'lost-link-guest', name: 'guest', value: guestId, 'data-testid': 'lost-link-guest' }),
          el('button', { type: 'submit', 'data-testid': 'show-link-button', text: 'Show their link' })
        ])
      ]),
      el('dialog', { 'aria-labelledby': 'guest-link-title', 'data-testid': 'guest-link-dialog' }, [
        el('h2', { id: 'guest-link-title', 'data-testid': 'guest-link-title' }),
        el('div', { class: 'copy-link' }, [
          el('input', { id: 'guest-link', readonly: '', 'data-testid': 'guest-link-input' }),
          el('button', { class: 'button-secondary copy-button', 'data-testid': 'guest-link-copy', text: 'Copy' }),
          el('span', { class: 'copy-status', 'data-testid': 'guest-link-copy-status' })
        ]),
        el('p', { 'data-testid': 'guest-link-warning' }),
        el('button', { type: 'button', 'data-testid': 'guest-link-dialog-cancel', text: 'Close' })
      ])
    ])
  ]);
}

const LINK = 'https://pc.example/p/ana-secret-0123456789';

function setUp({ answer = { status: 200, body: { name: 'Ana', link: LINK } }, guestId } = {}) {
  focusLog = [];
  const doc = lostLinkDocument(guestId);
  const calls = [];
  const fetchFn = async (url, init) => {
    calls.push({ url, init });
    if (answer instanceof Error) {
      throw answer;
    }
    return { status: answer.status, json: async () => answer.body };
  };
  startOrganizer(doc, { fetchFn, reload: () => calls.push('reload') });
  const part = (id) => byTestId(doc, id);
  return {
    doc,
    calls,
    form: part('lost-link-form'),
    button: part('show-link-button'),
    dialog: part('guest-link-dialog'),
    title: part('guest-link-title'),
    input: part('guest-link-input'),
    warning: part('guest-link-warning'),
    message: part('guest-link-message')
  };
}

test('submitting the picker is prevented and fetches the lookup for the chosen guest as JSON (BR1.2, W1 step 3)', async () => {
  const { form, calls } = setUp({ guestId: 'abc_DEF-123' });
  const submit = await fire(form, 'submit');
  assert.equal(submit.defaultPrevented, true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, '/o/S/guests/abc_DEF-123/link');
  assert.equal(calls[0].init.headers.accept, 'application/json');
  assert.equal(calls[0].init.method ?? 'GET', 'GET');
});

test('on 200 the dialog opens with the heading, link and warning, and focus on the link field (BR1.3, NFR4.1)', async () => {
  const { form, dialog, title, input, warning, message } = setUp();
  await fire(form, 'submit');
  assert.equal(dialog.open, true);
  assert.equal(title.textContent, "Ana's personal link");
  assert.equal(input.value, LINK);
  assert.equal(warning.textContent, "Send this only to Ana. If you open it yourself, you'll see who Ana is buying for.");
  assert.equal(message.textContent, '');
  assert.equal(focusLog.at(-1), input);
});

test('Close closes the dialog, empties the field, heading and warning, and returns focus to Show their link (BR1.3, R-06)', async () => {
  const { doc, form, button, dialog, title, input, warning } = setUp();
  await fire(form, 'submit');
  await fire(byTestId(doc, 'guest-link-dialog-cancel'), 'click');
  assert.equal(dialog.open, false);
  assert.deepEqual([input.value, title.textContent, warning.textContent], ['', '', '']);
  assert.equal(focusLog.at(-1), button);
});

test('Escape closes it the same way (NFR4.1, R-06)', async () => {
  const { form, button, dialog, title, input, warning } = setUp();
  await fire(form, 'submit');
  dialog.open = false; // the browser closes it on Escape, then fires "close"
  await fire(dialog, 'close');
  assert.deepEqual([input.value, title.textContent, warning.textContent], ['', '', '']);
  assert.equal(focusLog.at(-1), button);
});

test('on 404 the alert says the guest is no longer in the event, and no dialog opens (BR1.3)', async () => {
  const { form, dialog, message } = setUp({ answer: { status: 404, body: { error: 'not-found' } } });
  await fire(form, 'submit');
  assert.equal(message.textContent, 'That guest is no longer in the event. Reload the page to see who has joined.');
  assert.equal(dialog.open, false);
});

test('on a network failure, or any other answer, the alert says "Couldn\'t get the link. Try again." (BR1.3)', async () => {
  for (const answer of [new TypeError('network down'), { status: 500, body: null }, { status: 200, body: { name: 'Ana' } }]) {
    const { form, dialog, message } = setUp({ answer });
    await fire(form, 'submit');
    assert.equal(message.textContent, "Couldn't get the link. Try again.", JSON.stringify(answer));
    assert.equal(dialog.open, false);
  }
});

test('a later lookup clears an earlier alert (BR1.3)', async () => {
  const answers = [{ status: 404, body: {} }, { status: 200, body: { name: 'Ana', link: LINK } }];
  focusLog = [];
  const doc = lostLinkDocument();
  startOrganizer(doc, { fetchFn: async () => {
    const answer = answers.shift();
    return { status: answer.status, json: async () => answer.body };
  }, reload: () => {} });
  const form = byTestId(doc, 'lost-link-form');
  await fire(form, 'submit');
  assert.ok(byTestId(doc, 'guest-link-message').textContent.length > 0);
  await fire(form, 'submit');
  assert.equal(byTestId(doc, 'guest-link-message').textContent, '');
  assert.equal(byTestId(doc, 'guest-link-dialog').open, true);
});

test('a name with HTML stays text in the heading and warning (NFR3.1)', async () => {
  const name = '<b>x</b><script>alert(1)</script>';
  const { form, title, warning } = setUp({ answer: { status: 200, body: { name, link: LINK } } });
  await fire(form, 'submit');
  assert.equal(title.textContent, `${name}'s personal link`);
  assert.ok(warning.textContent.startsWith(`Send this only to ${name}.`));
  assert.equal(title.children.length, 0, 'no element was made from the name');
});

test('without showModal nothing is wired and the form submits normally (graceful degradation)', async () => {
  focusLog = [];
  const doc = lostLinkDocument();
  byTestId(doc, 'guest-link-dialog').showModal = undefined;
  const calls = [];
  startOrganizer(doc, { fetchFn: async (...args) => calls.push(args), reload: () => {} });
  const submit = await fire(byTestId(doc, 'lost-link-form'), 'submit');
  assert.equal(submit.defaultPrevented, false);
  assert.deepEqual(calls, []);
});

test('with no picker (no guests yet) nothing is wired and nothing throws', () => {
  const doc = el('body', {}, [el('p', { 'data-testid': 'lost-link-empty', text: 'No one has joined yet.' })]);
  assert.doesNotThrow(() => startOrganizer(doc, { fetchFn: async () => {}, reload: () => {} }));
});

test('start() wires the picker through startOrganizer, fetching with the window', async () => {
  focusLog = [];
  const doc = lostLinkDocument();
  const fetched = [];
  const win = {
    addEventListener() {},
    fetch: async (url) => {
      fetched.push(url);
      return { status: 200, json: async () => ({ name: 'Ana', link: LINK }) };
    },
    location: { reload() {} }
  };
  start(doc, {}, win);
  await fire(byTestId(doc, 'lost-link-form'), 'submit');
  assert.deepEqual(fetched, ['/o/S/guests/g1/link']);
  assert.equal(byTestId(doc, 'guest-link-dialog').open, true);
});
