// public/site.js: "+ Add a question" on the create-event form (host feedback
// 2026-12-24). With scripts on, the button shows and each click reveals the
// next hidden row and moves focus into it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wireNewQuestions } from '../../public/site.js';

class El {
  constructor(attributes = {}, children = []) {
    this.attributes = { ...attributes };
    this.hidden = 'hidden' in attributes;
    this.children = children;
    this.listeners = {};
    this.focused = false;
  }

  getAttribute(name) {
    return name in this.attributes ? this.attributes[name] : null;
  }

  hasAttribute(name) {
    return name in this.attributes;
  }

  addEventListener(type, fn) {
    (this.listeners[type] ??= []).push(fn);
  }

  click() {
    for (const fn of this.listeners.click ?? []) {
      fn({ preventDefault() {} });
    }
  }

  focus() {
    this.focused = true;
  }

  all() {
    return this.children.flatMap((child) => [child, ...child.all()]);
  }

  querySelector(selector) {
    return this.querySelectorAll(selector)[0] ?? null;
  }

  querySelectorAll(selector) {
    const id = selector.match(/^\[data-testid="([\w-]+)"\]$/);
    if (id) {
      return this.all().filter((el) => el.getAttribute('data-testid') === id[1]);
    }
    const attr = selector.match(/^\[([\w-]+)\]$/);
    if (attr) {
      return this.all().filter((el) => el.hasAttribute(attr[1]));
    }
    return this.all().filter((el) => el.tag === selector);
  }
}

function form(shown, total) {
  const inputs = [];
  const rows = Array.from({ length: total }, (_, index) => {
    const input = new El();
    input.tag = 'input';
    inputs.push(input);
    return new El({ 'data-new-question-row': '', ...(index >= shown ? { hidden: '' } : {}) }, [input]);
  });
  const list = new El({ 'data-testid': 'new-question-list' }, rows);
  const add = new El({ 'data-testid': 'new-question-add', hidden: '' });
  return { doc: new El({}, [list, add]), rows, inputs, add };
}

test('with scripts on, the Add button shows while rows are hidden', () => {
  const page = form(3, 5);
  wireNewQuestions(page.doc);
  assert.equal(page.add.hidden, false);
});

test('each click shows the next row and focuses its question', () => {
  const page = form(3, 5);
  wireNewQuestions(page.doc);
  page.add.click();
  assert.deepEqual(page.rows.map((row) => row.hidden), [false, false, false, false, true]);
  assert.equal(page.inputs[3].focused, true);
  assert.equal(page.add.hidden, false);
});

test('the button hides once every row shows, and extra clicks do nothing', () => {
  const page = form(3, 4);
  wireNewQuestions(page.doc);
  page.add.click();
  assert.equal(page.add.hidden, true);
  page.add.click();
  assert.deepEqual(page.rows.map((row) => row.hidden), [false, false, false, false]);
});

test('with every row already showing (a refused form), the button stays hidden', () => {
  const page = form(4, 4);
  wireNewQuestions(page.doc);
  assert.equal(page.add.hidden, true);
});

test('pages without the create form are left alone', () => {
  assert.doesNotThrow(() => wireNewQuestions(new El()));
});
