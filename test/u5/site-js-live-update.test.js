// public/site.js live organizer page (U5 revision 2: W2, BR5.1, NFR3.1,
// NFR4.1, NFR6.2, NFR9.1, NFR11.3; performance-design.md "The live update").
// The small fake document U2 built, extended with visibilityState, a fake
// clock the test advances by hand, a fake AbortController and a fake parser
// that returns fake documents. It holds only what the script uses.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wireLiveUpdate, takeLiveBaseline, wireCopyButtons, start, LIVE_INTERVAL_MS, LIVE_TIMEOUT_MS } from '../../public/site.js';

// ---- A tiny DOM stand-in -------------------------------------------------
let currentDoc = null;

const escape = (text) => String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

class FakeElement {
  constructor(tagName, attributes = {}, children = []) {
    this.tagName = tagName.toUpperCase();
    this.attributes = { ...attributes };
    this.textContent = attributes.text ?? '';
    delete this.attributes.text;
    this.value = attributes.value ?? '';
    this.children = [];
    this.parent = null;
    this.listeners = {};
    this.open = false;
    for (const child of children) {
      this.append(child);
    }
  }

  append(child) {
    child.parent = this;
    this.children.push(child);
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

  removeAttribute(name) {
    delete this.attributes[name];
  }

  matches(selector) {
    const attribute = selector.match(/^\[([\w-]+)(?:="([^"]*)")?\]$/);
    if (attribute) {
      return attribute[2] === undefined ? this.hasAttribute(attribute[1]) : this.getAttribute(attribute[1]) === attribute[2];
    }
    if (selector.startsWith('.')) {
      return (this.getAttribute('class') ?? '').split(' ').includes(selector.slice(1));
    }
    if (/[^\w-]/.test(selector)) {
      throw new Error(`the fake does not know the selector ${selector}`);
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
    while (node && !(node instanceof FakeElement && node.matches(selector))) {
      node = node.parent;
    }
    return node ?? null;
  }

  contains(other) {
    for (let node = other; node; node = node.parent) {
      if (node === this) {
        return true;
      }
    }
    return false;
  }

  replaceWith(fresh) {
    const siblings = this.parent.children;
    siblings[siblings.indexOf(this)] = fresh;
    fresh.parent = this.parent;
    this.parent = null;
  }

  cloneNode() {
    const copy = new FakeElement(this.tagName, { ...this.attributes, text: this.textContent });
    copy.value = this.value;
    for (const child of this.children) {
      copy.append(child.cloneNode(true));
    }
    return copy;
  }

  get outerHTML() {
    const attributes = Object.entries(this.attributes).map(([key, value]) => ` ${key}="${escape(value)}"`).join('');
    const tag = this.tagName.toLowerCase();
    return `<${tag}${attributes}>${escape(this.textContent)}${this.children.map((child) => child.outerHTML).join('')}</${tag}>`;
  }

  addEventListener(type, listener) {
    (this.listeners[type] ??= []).push(listener);
  }

  focus() {
    if (currentDoc) {
      currentDoc.activeElement = this;
    }
  }

  showModal() {
    this.open = true;
  }

  close() {
    this.open = false;
  }

  submit() {}

  // The script must never write markup (NFR3.1).
  set innerHTML(value) {
    throw new Error(`innerHTML was set to ${value}`);
  }
}

class FakeDocument extends FakeElement {
  constructor(children) {
    super('body', {}, children);
    this.visibilityState = 'visible';
    this.activeElement = this;
    this.imported = 0;
  }

  importNode(node, deep) {
    assert.equal(deep, true, 'a deep import');
    this.imported += 1;
    return node.cloneNode(true);
  }
}

const el = (tag, attributes, children) => new FakeElement(tag, attributes, children);
const byTestId = (root, id) => root.querySelector(`[data-testid="${id}"]`);

async function fire(target, type) {
  const event = { type, target, currentTarget: target, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } };
  await Promise.all((target.listeners[type] ?? []).map((listener) => listener(event)));
  return event;
}

const settle = async () => {
  for (let index = 0; index < 10; index += 1) {
    await new Promise((resolve) => setImmediate(resolve));
  }
};

// ---- S2 as src/pages/organizer.js builds it --------------------------------

// guests: [{ id, name, email, link }]; state: too-few | ready | locked.
function organizerParts({ guests = [], state = 'too-few', questions = 'What do you like?', expectations = 'About $25.', mascot = false } = {}) {
  const whoJoined = el('div', { class: 'who-joined', 'data-live-part': 'who-joined', 'data-joined-count': String(guests.length) }, [
    el('h2', { id: 'who-joined-heading', 'data-testid': 'who-joined-heading', text: guests.length ? `Who has joined: ${guests.length}` : 'Who has joined' }),
    el('ul', { 'data-testid': 'joined-names' }, guests.map((guest) => el('li', { text: guest.name })))
  ]);
  const rows = guests.map((guest, index) =>
    el('li', { class: 'question-row guest-link-row', 'data-guest-id': guest.id, 'data-testid': 'guest-link-row' }, [
      el('p', { class: 'guest-link-name', text: `${guest.name} (${guest.email})` }),
      el('div', { class: 'copy-link' }, [
        el('label', { for: `guest-link-${index + 1}`, text: `${guest.name}'s personal link` }),
        el('input', { id: `guest-link-${index + 1}`, readonly: '', value: guest.link, 'data-testid': `guest-link-${index + 1}-input` }),
        el('button', { class: 'button-secondary copy-button', 'data-testid': `guest-link-${index + 1}-copy`, text: 'Copy' }),
        el('span', { class: 'copy-status', 'data-testid': `guest-link-${index + 1}-copy-status` })
      ])
    ]));
  const lostLink = el('section', { 'data-testid': 'lost-link-section', 'data-live-part': 'lost-link' }, [
    el('h2', { id: 'lost-link-heading', tabindex: '-1', text: 'Lost a link?' }),
    ...(guests.length
      ? [el('p', { class: 'lost-link-warning', text: 'Send each link only to that guest.' }), el('ol', { class: 'question-list guest-link-list', 'data-testid': 'guest-link-list' }, rows)]
      : [el('p', { 'data-testid': 'lost-link-empty', text: 'No one has joined yet.' })])
  ]);
  const control = {
    'too-few': [el('button', { type: 'button', disabled: '', 'data-testid': 'start-draw-button', text: 'Start the draw' })],
    ready: [
      el('a', { class: 'button-primary', href: '/o/S/draw', 'data-testid': 'start-draw-button', text: 'Start the draw' }),
      el('dialog', { 'data-testid': 'start-draw-dialog' }, [
        el('form', { 'data-testid': 'start-draw-dialog-form' }, [
          el('button', { type: 'button', 'data-testid': 'start-draw-dialog-cancel', text: 'Cancel' }),
          el('button', { type: 'button', 'data-testid': 'start-draw-dialog-confirm', text: 'Start the draw' })
        ])
      ])
    ],
    locked: []
  }[state];
  const drawBar = el('section', { class: 'draw-bar', 'data-testid': 'draw-bar', 'data-live-part': 'draw-bar', 'data-draw-state': state }, [
    el('p', { 'data-testid': 'draw-status', role: 'status', text: state === 'too-few' ? 'Need 3' : `${guests.length} people: ${state}` }),
    ...control
  ]);
  const links = el('section', { 'data-testid': 'links-section' }, [
    el('div', { class: 'copy-link' }, [
      el('input', { value: 'https://pc.example/o/S', 'data-testid': 'organizer-link-input' }),
      el('button', { class: 'button-secondary copy-button', 'data-testid': 'organizer-link-copy', text: 'Copy' }),
      el('span', { class: 'copy-status' })
    ])
  ]);
  const whoSection = el('section', { class: 'page-section' }, [whoJoined, el('fieldset', { 'data-testid': 'take-part-choice' })]);
  const gift = el('section', { 'data-testid': 'expectations-section' }, [el('textarea', { 'data-testid': 'gift-expectations-text', value: expectations })]);
  const questionsSection = el('section', { 'data-testid': 'questions-section' }, [el('ol', { 'data-testid': 'question-list-text', text: questions })]);
  const parts = [links, whoSection, gift, questionsSection, lostLink, drawBar];
  return mascot ? [...parts, el('div', { class: 'mascot', 'aria-hidden': 'true', 'data-testid': 'mascot' })] : parts;
}

const page = (options) => new FakeDocument(organizerParts(options));
const part = (root, name) => root.querySelector(`[data-live-part="${name}"]`);

const ANA = { id: 'g-ana', name: 'Ana', email: 'ana@example.com', link: 'https://pc.example/p/ana' };
const BEN = { id: 'g-ben', name: 'Ben', email: 'ben@example.com', link: 'https://pc.example/p/ben' };
const CY = { id: 'g-cy', name: 'Cy', email: 'cy@example.com', link: 'https://pc.example/p/cy' };

// A clock the test advances by hand.
function fakeClock() {
  let now = 0;
  let nextId = 1;
  const timers = new Map();
  return {
    timers,
    setTimeout(fn, ms) {
      const id = nextId;
      nextId += 1;
      timers.set(id, { fn, at: now + ms });
      return id;
    },
    clearTimeout(id) {
      timers.delete(id);
    },
    async advance(ms) {
      const until = now + ms;
      for (;;) {
        const due = [...timers.entries()].filter(([, timer]) => timer.at <= until).sort((a, b) => a[1].at - b[1].at)[0];
        if (!due) {
          break;
        }
        timers.delete(due[0]);
        now = due[1].at;
        due[1].fn();
        await settle();
      }
      now = until;
      await settle();
    }
  };
}

function fakeAbortController() {
  const signal = { aborted: false, listeners: [], addEventListener(type, fn) { this.listeners.push(fn); } };
  return { signal, abort() { signal.aborted = true; signal.listeners.forEach((fn) => fn()); } };
}

// Wires the live update on `doc`. `answer` is what the next fetch gives:
// { status, doc } (doc parsed from the body), an Error to throw, or 'hang'.
function setUp(doc, { answer = { status: 200, doc: page() }, clipboard } = {}) {
  currentDoc = doc;
  const clock = fakeClock();
  const calls = { fetch: [], reload: 0, parsed: [] };
  const state = { answer };
  const pages = new Map();
  const net = {
    path: () => '/o/S',
    fetchFn: (url, init) => {
      calls.fetch.push({ url, init });
      const current = typeof state.answer === 'function' ? state.answer() : state.answer;
      if (current instanceof Error) {
        return Promise.reject(current);
      }
      if (current === 'hang') {
        return new Promise((resolve, reject) => init.signal.addEventListener('abort', () => reject(new Error('aborted'))));
      }
      const key = `page-${pages.size}`;
      pages.set(key, current.doc);
      return Promise.resolve({ status: current.status, text: async () => key });
    },
    parseHtml: (text) => {
      calls.parsed.push(text);
      return pages.get(text) ?? new FakeDocument([]);
    },
    reload: () => {
      calls.reload += 1;
    },
    abort: fakeAbortController,
    clipboard
  };
  const baseline = takeLiveBaseline(doc);
  wireLiveUpdate(doc, net, clock, baseline);
  return { clock, calls, state, net };
}

// ---- Timing ---------------------------------------------------------------

test('checks every 10 s while visible, none while hidden, one at once on becoming visible (BR5.1, NFR6.2)', async () => {
  assert.equal(LIVE_INTERVAL_MS, 10000);
  const doc = page();
  const { clock, calls } = setUp(doc);
  assert.equal(calls.fetch.length, 0, 'nothing at load');
  await clock.advance(9999);
  assert.equal(calls.fetch.length, 0);
  await clock.advance(1);
  assert.equal(calls.fetch.length, 1, 'one at 10 s');
  await clock.advance(10000);
  assert.equal(calls.fetch.length, 2, 'one per 10 s');
  doc.visibilityState = 'hidden';
  await fire(doc, 'visibilitychange');
  await clock.advance(60000);
  assert.equal(calls.fetch.length, 2, 'no request while hidden');
  doc.visibilityState = 'visible';
  await fire(doc, 'visibilitychange');
  assert.equal(calls.fetch.length, 3, 'one at once on becoming visible');
  await clock.advance(10000);
  assert.equal(calls.fetch.length, 4);
});

test('never two checks at once (BR5.1)', async () => {
  const doc = page();
  const { clock, calls, state } = setUp(doc);
  state.answer = 'hang'; // answers only when aborted, at 8 s
  await clock.advance(10000);
  assert.equal(calls.fetch.length, 1);
  doc.visibilityState = 'hidden';
  await fire(doc, 'visibilitychange');
  doc.visibilityState = 'visible';
  await fire(doc, 'visibilitychange');
  await clock.advance(5000);
  assert.equal(calls.fetch.length, 1, 'no second check while one runs');
  state.answer = { status: 200, doc: page() };
  await clock.advance(3000 + 10000);
  assert.equal(calls.fetch.length, 2, 'the next one runs after the first ends');
});

test('a check longer than 8 s is aborted and the next is still scheduled (BR5.1, NFR9.1)', async () => {
  assert.equal(LIVE_TIMEOUT_MS, 8000);
  const doc = page();
  const { clock, calls, state } = setUp(doc);
  state.answer = 'hang';
  await clock.advance(10000);
  assert.equal(calls.fetch.length, 1);
  await clock.advance(7999);
  assert.equal(calls.fetch[0].init.signal.aborted, false);
  await clock.advance(1);
  assert.equal(calls.fetch[0].init.signal.aborted, true, 'aborted at 8 s');
  state.answer = { status: 200, doc: page() };
  await clock.advance(10000);
  assert.equal(calls.fetch.length, 2, 'the next check ran');
});

test('the fetch is the page\'s own address, same-origin, no-store, with credentials same-origin (BR1.2, NFR2.6)', async () => {
  const { clock, calls } = setUp(page());
  await clock.advance(10000);
  const [{ url, init }] = calls.fetch;
  assert.equal(url, '/o/S');
  assert.equal(init.cache, 'no-store');
  assert.equal(init.credentials, 'same-origin');
  assert.equal(init.headers.accept, 'text/html');
  assert.equal(init.method ?? 'GET', 'GET');
  assert.ok(init.signal, 'an abort signal');
});

// ---- Odd answers (NFR9.1) -------------------------------------------------

test('a 404 reloads the page, and checking stops (U2 BR6.1)', async () => {
  const { clock, calls } = setUp(page(), { answer: { status: 404, doc: page() } });
  await clock.advance(10000);
  assert.equal(calls.reload, 1);
  await clock.advance(30000);
  assert.equal(calls.fetch.length, 1, 'no more checks after a reload');
});

test('a 500, a thrown fetch, or an answer with no parts changes nothing; the next check still runs (NFR9.1)', async () => {
  for (const answer of [{ status: 500, doc: page({ guests: [ANA] }) }, new TypeError('network down'), { status: 200, doc: new FakeDocument([el('p', { text: 'odd' })]) }]) {
    const doc = page();
    const before = doc.children.slice();
    const { clock, calls } = setUp(doc, { answer });
    await clock.advance(10000);
    assert.deepEqual(doc.children, before, 'the same parts');
    assert.equal(calls.reload, 0);
    assert.equal(doc.imported, 0);
    await clock.advance(10000);
    assert.equal(calls.fetch.length, 2, 'tried again');
  }
});

// ---- Swapping parts -------------------------------------------------------

test('a changed "Lost a link?" and Who has joined are swapped in; unchanged parts are not (BR5.1, US1.6)', async () => {
  const doc = page({ guests: [ANA] });
  const oldBar = part(doc, 'draw-bar');
  const { clock } = setUp(doc, { answer: { status: 200, doc: page({ guests: [ANA, BEN] }) } });
  await clock.advance(10000);
  assert.equal(part(doc, 'lost-link').querySelectorAll('[data-guest-id]').length, 2);
  assert.equal(byTestId(part(doc, 'who-joined'), 'who-joined-heading').textContent, 'Who has joined: 2');
  assert.equal(part(doc, 'draw-bar'), oldBar, 'the draw bar did not change, so it stays');
  assert.equal(doc.imported, 2);
  await clock.advance(10000);
  assert.equal(doc.imported, 2, 'the same answer again swaps nothing');
});

test('the snowman waves when Who has joined shows more people, and not when fewer (owner request 2026-12-23)', async () => {
  const doc = page({ guests: [ANA], mascot: true });
  const mascot = byTestId(doc, 'mascot');
  let answer = { status: 200, doc: page({ guests: [ANA, BEN], mascot: true }) };
  const { clock } = setUp(doc, { answer: () => answer });
  await clock.advance(10000);
  assert.equal(mascot.getAttribute('data-waving'), 'true', 'one more person joined');
  await clock.advance(5000);
  assert.equal(mascot.getAttribute('data-waving'), null, 'the wave ends');
  answer = { status: 200, doc: page({ guests: [ANA], mascot: true }) };
  await clock.advance(10000);
  assert.equal(byTestId(part(doc, 'who-joined'), 'who-joined-heading').textContent, 'Who has joined: 1');
  assert.equal(mascot.getAttribute('data-waving'), null, 'a withdrawal does not wave');
});

test('new Copy buttons work after a swap, and an old button is not wired twice (BR1.3, BR5.1)', async () => {
  const written = [];
  const clipboard = { writeText: async (text) => written.push(text) };
  const doc = page({ guests: [ANA] });
  wireCopyButtons(doc, clipboard); // as start() does
  const organizerCopy = byTestId(doc, 'organizer-link-copy');
  const { clock } = setUp(doc, { answer: { status: 200, doc: page({ guests: [ANA, BEN] }) }, clipboard });
  await clock.advance(10000);
  const benCopy = part(doc, 'lost-link').querySelectorAll('.copy-button')[1];
  await fire(benCopy, 'click');
  assert.deepEqual(written, [BEN.link]);
  assert.equal(benCopy.closest('.copy-link').querySelector('.copy-status').textContent, 'Copied');
  assert.equal(benCopy.listeners.click.length, 1);
  assert.equal(organizerCopy.listeners.click.length, 1, 'a button outside the part is not wired again');
});

test('wireCopyButtons wires each Copy in the given root only (BR1.3)', async () => {
  const written = [];
  const doc = page({ guests: [ANA, BEN] });
  wireCopyButtons(part(doc, 'lost-link'), { writeText: async (text) => written.push(text) });
  assert.equal(byTestId(doc, 'organizer-link-copy').listeners.click, undefined);
  await fire(byTestId(doc, 'guest-link-2-copy'), 'click');
  assert.deepEqual(written, [BEN.link]);
});

test('focus on guest B\'s Copy moves to B\'s new Copy; on B\'s field to B\'s new field (BR5.1, NFR4.1)', async () => {
  for (const control of ['.copy-button', 'input']) {
    const doc = page({ guests: [ANA, BEN] });
    const { clock } = setUp(doc, { answer: { status: 200, doc: page({ guests: [ANA, CY, BEN] }) } });
    const oldRow = part(doc, 'lost-link').querySelectorAll('[data-guest-id]')[1];
    oldRow.querySelector(control).focus();
    await clock.advance(10000);
    const active = doc.activeElement;
    assert.notEqual(active.closest('[data-guest-id]'), oldRow, 'a new row');
    assert.equal(active.closest('[data-guest-id]').getAttribute('data-guest-id'), BEN.id);
    assert.ok(active.matches(control), control);
    assert.ok(part(doc, 'lost-link').contains(active), 'in the page');
  }
});

test('if the focused guest\'s row is gone, focus moves to the section heading (BR1.4, BR5.1)', async () => {
  const doc = page({ guests: [ANA, BEN] });
  const { clock } = setUp(doc, { answer: { status: 200, doc: page({ guests: [ANA] }) } });
  part(doc, 'lost-link').querySelectorAll('.copy-button')[1].focus();
  await clock.advance(10000);
  assert.equal(doc.activeElement, part(doc, 'lost-link').querySelector('h2'));
});

test('focus outside "Lost a link?" is left where it is (NFR4.1)', async () => {
  const doc = page({ guests: [ANA] });
  const { clock } = setUp(doc, { answer: { status: 200, doc: page({ guests: [ANA, BEN] }) } });
  const field = byTestId(doc, 'gift-expectations-text');
  field.focus();
  await clock.advance(10000);
  assert.equal(doc.activeElement, field);
});

test('a changed draw bar is swapped and its new Start the draw opens its dialog (BR5.1, U4 BR2.1)', async () => {
  const doc = page({ guests: [ANA, BEN] });
  const { clock } = setUp(doc, { answer: { status: 200, doc: page({ guests: [ANA, BEN, CY], state: 'ready' }) } });
  await clock.advance(10000);
  const bar = part(doc, 'draw-bar');
  assert.equal(bar.getAttribute('data-draw-state'), 'ready');
  const click = await fire(byTestId(bar, 'start-draw-button'), 'click');
  assert.equal(click.defaultPrevented, true);
  assert.equal(byTestId(bar, 'start-draw-dialog').open, true);
});

test('while the draw dialog is open or focus is in the bar, the bar is not swapped; it is tried again later (BR5.1)', async () => {
  const doc = page({ guests: [ANA, BEN, CY], state: 'ready' });
  const { clock, state } = setUp(doc, { answer: { status: 200, doc: page({ guests: [ANA, BEN, CY, { ...ANA, id: 'g-dee', name: 'Dee' }], state: 'ready' }) } });
  const bar = part(doc, 'draw-bar');
  byTestId(bar, 'start-draw-dialog').open = true;
  await clock.advance(10000);
  assert.equal(part(doc, 'draw-bar'), bar, 'not swapped while the dialog is open');
  assert.equal(part(doc, 'lost-link').querySelectorAll('[data-guest-id]').length, 4, 'the list still updates');
  byTestId(bar, 'start-draw-dialog').open = false;
  byTestId(bar, 'start-draw-button').focus();
  await clock.advance(10000);
  assert.equal(part(doc, 'draw-bar'), bar, 'not swapped with focus inside');
  doc.activeElement = doc;
  state.answer = { status: 200, doc: page({ guests: [ANA, BEN, CY, { ...ANA, id: 'g-dee', name: 'Dee' }], state: 'ready' }) };
  await clock.advance(10000);
  assert.notEqual(part(doc, 'draw-bar'), bar, 'swapped once it is free');
});

test('an answer showing the drawn bar reloads the page (BR5.1)', async () => {
  const doc = page({ guests: [ANA, BEN, CY], state: 'ready' });
  const { clock, calls } = setUp(doc, { answer: { status: 200, doc: page({ guests: [ANA, BEN, CY], state: 'locked' }) } });
  await clock.advance(10000);
  assert.equal(calls.reload, 1);
  assert.equal(doc.imported, 0, 'nothing swapped first');
});

test('the questions, gift expectations and take-part sections are never touched (BR5.1)', async () => {
  const doc = page({ guests: [ANA] });
  const [links, whoSection, gift, questions] = doc.children;
  const takePart = byTestId(whoSection, 'take-part-choice');
  const { clock } = setUp(doc, { answer: { status: 200, doc: page({ guests: [ANA, BEN], questions: 'Changed?', expectations: 'Changed.' }) } });
  await clock.advance(10000);
  assert.equal(doc.children[0], links);
  assert.equal(doc.children[2], gift);
  assert.equal(doc.children[3], questions);
  assert.equal(byTestId(doc, 'take-part-choice'), takePart);
  assert.equal(byTestId(doc, 'question-list-text').textContent, 'What do you like?');
  assert.equal(byTestId(doc, 'gift-expectations-text').value, 'About $25.');
});

test('a guest name with HTML stays text after the swap (NFR3.1)', async () => {
  const name = '<b>x</b><script>alert(1)</script>';
  const doc = page();
  const { clock } = setUp(doc, { answer: { status: 200, doc: page({ guests: [{ ...ANA, name }] }) } });
  await clock.advance(10000);
  const label = part(doc, 'lost-link').querySelector('.guest-link-name');
  assert.equal(label.textContent, `${name} (ana@example.com)`);
  assert.equal(label.children.length, 0, 'no element was made from the name');
});

test('the baseline is the server HTML, not the live page: a "Copied" status does not count as a change (BR5.1, R-04)', async () => {
  const doc = page({ guests: [ANA] });
  const { clock } = setUp(doc, { answer: { status: 200, doc: page({ guests: [ANA] }) } });
  part(doc, 'lost-link').querySelector('.copy-status').textContent = 'Copied';
  await clock.advance(10000);
  assert.equal(doc.imported, 0);
});

test('a page with no live part is not wired and makes no request (BR5.1)', async () => {
  const doc = new FakeDocument([el('form', { 'data-testid': 'entry-form' })]);
  assert.equal(takeLiveBaseline(doc), null);
  const clock = fakeClock();
  const calls = [];
  wireLiveUpdate(doc, { fetchFn: async (...args) => calls.push(args), reload() {}, parseHtml() {}, path: () => '/p/x', abort: fakeAbortController }, clock);
  await clock.advance(60000);
  assert.deepEqual(calls, []);
});

test('start() takes the baseline first and wires the live update with the window\'s parser, timers and AbortController', async () => {
  const doc = page({ guests: [ANA] });
  currentDoc = doc;
  const clock = fakeClock();
  const answers = new Map();
  class FakeParser {
    parseFromString(text, type) {
      assert.equal(type, 'text/html');
      return answers.get(text);
    }
  }
  const fetched = [];
  const win = {
    addEventListener() {},
    fetch: async (url, init) => {
      fetched.push({ url, init });
      answers.set('next', page({ guests: [ANA, BEN] }));
      return { status: 200, text: async () => 'next' };
    },
    location: { pathname: '/o/S', reload() {} },
    DOMParser: FakeParser,
    AbortController: function AbortController() {
      return fakeAbortController();
    },
    setTimeout: (fn, ms) => clock.setTimeout(fn, ms),
    clearTimeout: (id) => clock.clearTimeout(id)
  };
  const written = [];
  start(doc, { clipboard: { writeText: async (text) => written.push(text) } }, win);
  await clock.advance(10000);
  assert.equal(fetched.length, 1);
  assert.equal(fetched[0].url, '/o/S');
  const rows = part(doc, 'lost-link').querySelectorAll('[data-guest-id]');
  assert.equal(rows.length, 2);
  await fire(rows[1].querySelector('.copy-button'), 'click');
  assert.deepEqual(written, [BEN.link]);
});
