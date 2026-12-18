// Frontend behaviour: public/site.js with a small fake document (BR5.2,
// BR5.3, BR5.4) and the pages' keyboard and label structure (BR5.6, NFR4.1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  handleSubmit,
  copyLink,
  focusErrorSummary,
  restoreButtons,
  start
} from '../../public/site.js';
import { startTestApp, postForm, createEventVia, currentEventId, seedQuestions } from './helpers/index.js';

// A tiny stand-in for DOM elements: only what site.js uses.
class FakeElement {
  constructor({ attributes = {}, textContent = '', value = '', children = {} } = {}) {
    this.attributes = { ...attributes };
    this.textContent = textContent;
    this.value = value;
    this.disabled = false;
    this.children = children;
    this.listeners = {};
    this.focused = false;
    this.selected = false;
    this.parent = null;
    for (const child of Object.values(children).flat()) {
      child.parent ??= this; // the first container is the real parent
    }
  }

  getAttribute(name) {
    return this.attributes[name] ?? null;
  }

  setAttribute(name, value) {
    this.attributes[name] = String(value);
  }

  querySelector(selector) {
    return this.querySelectorAll(selector)[0] ?? null;
  }

  querySelectorAll(selector) {
    return this.children[selector] ?? [];
  }

  closest(selector) {
    let node = this.parent;
    while (node && !(node.attributes.class ?? '').split(' ').includes(selector.replace('.', ''))) {
      node = node.parent;
    }
    return node;
  }

  addEventListener(type, listener) {
    (this.listeners[type] ??= []).push(listener);
  }

  focus() {
    this.focused = true;
  }

  select() {
    this.selected = true;
  }
}

function fakeForm(label, submittingLabel) {
  const button = new FakeElement({ attributes: { 'data-submitting-label': submittingLabel }, textContent: label });
  const form = new FakeElement({ children: { '[data-submitting-label]': [button] } });
  return { form, button };
}

function submitEvent(form) {
  return {
    currentTarget: form,
    prevented: false,
    preventDefault() {
      this.prevented = true;
    }
  };
}

test('on submit the button shows its "…ing" label and is disabled (BR5.2)', () => {
  for (const [label, submitting] of [['Create event', 'Creating…'], ['Join', 'Joining…'], ['Start the draw', 'Starting…']]) {
    const { form, button } = fakeForm(label, submitting);
    const event = submitEvent(form);
    handleSubmit(event);
    assert.equal(button.textContent, submitting);
    assert.equal(button.disabled, true);
    assert.equal(event.prevented, false, 'the first press submits');
  }
});

test('a second press while waiting is stopped (BR5.2, NFR10.4)', () => {
  const { form } = fakeForm('Join', 'Joining…');
  handleSubmit(submitEvent(form));
  const second = submitEvent(form);
  handleSubmit(second);
  assert.equal(second.prevented, true);
});

test('restoreButtons puts the label back when the page is shown again from history', () => {
  const { form, button } = fakeForm('Join', 'Joining…');
  handleSubmit(submitEvent(form));
  const doc = new FakeElement({ children: { '[data-submitting-label]': [button] } });
  restoreButtons(doc);
  assert.equal(button.textContent, 'Join');
  assert.equal(button.disabled, false);
});

function fakeCopyLink(value) {
  const input = new FakeElement({ value });
  const status = new FakeElement();
  const button = new FakeElement({ attributes: { class: 'button-secondary copy-button' }, textContent: 'Copy' });
  const container = new FakeElement({
    attributes: { class: 'copy-link' },
    children: { input: [input], '.copy-status': [status], '.copy-button': [button] }
  });
  return { container, input, status, button };
}

test('Copy writes the link and shows "Copied" in the polite live region (BR5.4)', async () => {
  const { input, status, button } = fakeCopyLink('http://santa.example.test/e/abc');
  const written = [];
  await copyLink(button, { writeText: async (text) => written.push(text) });
  assert.deepEqual(written, ['http://santa.example.test/e/abc']);
  assert.equal(status.textContent, 'Copied');
  assert.equal(input.selected, false);
});

test('when the clipboard fails or is missing, the link text is selected for manual copy (BR5.4)', async () => {
  const failing = fakeCopyLink('http://santa.example.test/o/abc');
  await copyLink(failing.button, { writeText: async () => { throw new Error('denied'); } });
  assert.equal(failing.input.selected, true);
  assert.equal(failing.input.focused, true);
  assert.equal(failing.status.textContent, '');
  const missing = fakeCopyLink('http://santa.example.test/p/abc');
  await copyLink(missing.button, undefined);
  assert.equal(missing.input.selected, true);
});

test('focus moves to the error summary when there is one (BR5.3)', () => {
  const summary = new FakeElement();
  const doc = new FakeElement({ children: { '[data-testid="error-summary"]': [summary] } });
  assert.equal(focusErrorSummary(doc), true);
  assert.equal(summary.focused, true);
  assert.equal(focusErrorSummary(new FakeElement()), false);
});

test('start wires every form, every Copy button and the history restore', async () => {
  const { form, button } = fakeForm('Join', 'Joining…');
  const copy = fakeCopyLink('http://santa.example.test/e/abc');
  const summary = new FakeElement();
  const doc = new FakeElement({
    children: {
      form: [form],
      '.copy-button': [copy.button],
      '[data-testid="error-summary"]': [summary],
      '[data-submitting-label]': [button]
    }
  });
  const win = new FakeElement();
  const written = [];
  start(doc, { clipboard: { writeText: async (text) => written.push(text) } }, win);
  assert.equal(summary.focused, true);
  form.listeners.submit[0](submitEvent(form));
  assert.equal(button.disabled, true);
  await copy.button.listeners.click[0]();
  assert.deepEqual(written, ['http://santa.example.test/e/abc']);
  win.listeners.pageshow[0]({ persisted: true });
  assert.equal(button.disabled, false);
});

test('pages put the skip link first, tie every field to a label and link the summary to fields (BR5.6, NFR4.1)', async () => {
  const app = await startTestApp();
  try {
    const invalidCreate = await (await postForm(`${app.mainUrl}/events`, { name: '' })).text();
    await createEventVia(app);
    const eventId = currentEventId(app.store);
    seedQuestions(app.store, [{ text: 'Hobbies?', required: true }]);
    const invalidJoin = await (await postForm(`${app.mainUrl}/e/${eventId}/join`, { name: '' })).text();
    for (const page of [invalidCreate, invalidJoin]) {
      const body = page.slice(page.indexOf('<body>'));
      assert.match(body, /^<body>\s*<a class="skip-link" href="#main"[^>]*>Skip to main content<\/a>/);
      assert.ok(page.includes('<main id="main"'));
      const fieldIds = [...page.matchAll(/<(?:input|textarea)[^>]*\sid="([^"]+)"/g)].map((match) => match[1]);
      assert.ok(fieldIds.length >= 2);
      for (const id of fieldIds) {
        assert.ok(page.includes(`<label for="${id}">`), `no label for ${id}`);
      }
      const summaryLinks = [...page.matchAll(/<a href="#(field-[^"]+)">/g)].map((match) => match[1]);
      assert.ok(summaryLinks.length >= 1);
      for (const id of summaryLinks) {
        assert.ok(fieldIds.includes(id), `summary links to missing field ${id}`);
      }
      assert.match(page, /role="alert"[^>]*tabindex="-1"[^>]*data-testid="error-summary"/);
    }
  } finally {
    await app.close();
  }
});
