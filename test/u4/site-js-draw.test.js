// public/site.js "Start the draw?" behaviour with a small fake document, as
// U2 and U3 built it (BR2.1, C-04; AC4.2.2, AC4.2.3, NFR4.1). The fake holds
// only what the script uses.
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

// The S2 draw bar as src/pages/organizer.js builds it, in each state.
function drawDocument(state = 'ready') {
  const status = el('p', { id: 'draw-status', role: 'status', 'data-testid': 'draw-status', text: '3 people are in.' });
  const children = {
    ready: [
      status,
      el('a', { class: 'button-primary', href: '/o/S/draw', 'data-testid': 'start-draw-button', text: 'Start the draw' }),
      el('dialog', { 'data-testid': 'start-draw-dialog' }, [
        el('h2', { id: 'start-draw-title', text: 'Start the draw?' }),
        el('p', { 'data-testid': 'start-draw-dialog-text' }),
        el('form', { method: 'post', action: '/o/S/draw', 'data-testid': 'start-draw-dialog-form' }, [
          el('button', { type: 'button', 'data-testid': 'start-draw-dialog-cancel', text: 'Cancel' }),
          el('button', { type: 'button', 'data-testid': 'start-draw-dialog-confirm', text: 'Start the draw' })
        ])
      ])
    ],
    'too-few': [status, el('button', { type: 'button', disabled: '', 'aria-describedby': 'draw-status', 'data-testid': 'start-draw-button' })],
    locked: [status]
  }[state];
  return el('body', {}, [el('section', { class: 'draw-bar', 'data-testid': 'draw-bar' }, children)]);
}

function setUp(state) {
  focusLog = [];
  const doc = drawDocument(state);
  const calls = [];
  startOrganizer(doc, { fetchFn: async (...args) => calls.push(args), reload: () => calls.push('reload') });
  return { doc, calls, link: byTestId(doc, 'start-draw-button'), dialog: byTestId(doc, 'start-draw-dialog'), form: byTestId(doc, 'start-draw-dialog-form') };
}

test('a click on Start the draw is prevented and opens the dialog, with Cancel focused (BR2.1, C-04)', () => {
  const { doc, link, dialog, form } = setUp();
  const click = fire(link, 'click');
  assert.equal(click.defaultPrevented, true);
  assert.equal(dialog.open, true);
  assert.equal(focusLog.at(-1), byTestId(doc, 'start-draw-dialog-cancel'), 'the safe choice first');
  assert.equal(form.submitted, 0);
});

test('Cancel closes the dialog, sends nothing and returns focus to Start the draw (AC4.2.2, AC4.2.3)', () => {
  const { doc, link, dialog, form, calls } = setUp();
  fire(link, 'click');
  fire(byTestId(doc, 'start-draw-dialog-cancel'), 'click');
  assert.equal(dialog.open, false);
  assert.equal(form.submitted, 0);
  assert.deepEqual(calls, []);
  assert.equal(focusLog.at(-1), link);
});

test('Escape closes the dialog, sends nothing and returns focus to Start the draw (AC4.2.3, NFR4.1)', () => {
  const { link, dialog, form, calls } = setUp();
  fire(link, 'click');
  dialog.open = false; // the browser closes it on Escape, then fires "close"
  fire(dialog, 'close');
  assert.equal(form.submitted, 0);
  assert.deepEqual(calls, []);
  assert.equal(focusLog.at(-1), link);
});

test('the dialog\'s Start the draw submits its form once and closes the dialog (BR2.1, W2 step 3)', () => {
  const { doc, link, dialog, form } = setUp();
  fire(link, 'click');
  fire(byTestId(doc, 'start-draw-dialog-confirm'), 'click');
  assert.equal(form.submitted, 1);
  assert.equal(dialog.open, false);
});

test('the dialog opens again after a Cancel (BR2.1)', () => {
  const { doc, link, dialog } = setUp();
  fire(link, 'click');
  fire(byTestId(doc, 'start-draw-dialog-cancel'), 'click');
  fire(link, 'click');
  assert.equal(dialog.open, true);
});

test('with the too-few or the locked bar nothing is wired (BR1.1, BR3.3)', () => {
  const tooFew = setUp('too-few');
  assert.equal(tooFew.link.disabled, true);
  assert.deepEqual(tooFew.link.listeners, {}, 'no listener on the disabled button');
  const locked = setUp('locked');
  assert.equal(locked.link, null);
  assert.doesNotThrow(() => setUp('locked'));
});

test('without showModal the link is left to open the confirmation page (graceful degradation)', () => {
  focusLog = [];
  const doc = drawDocument();
  byTestId(doc, 'start-draw-dialog').showModal = undefined;
  startOrganizer(doc, { fetchFn: async () => {}, reload: () => {} });
  const click = fire(byTestId(doc, 'start-draw-button'), 'click');
  assert.equal(click.defaultPrevented, false);
});

test('start() wires the draw dialog through startOrganizer', () => {
  focusLog = [];
  const doc = drawDocument();
  const win = { addEventListener() {}, fetch: async () => ({}), location: { reload() {} } };
  start(doc, {}, win);
  fire(byTestId(doc, 'start-draw-button'), 'click');
  assert.equal(byTestId(doc, 'start-draw-dialog').open, true);
});
