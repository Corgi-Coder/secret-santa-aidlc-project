// public/site.js peeking elves (owner request 2026-12-24): every 15 to 30
// seconds an elf peeks over the striped top edge of a section on screen,
// then ducks back. Never under reduced motion, never while the tab is
// hidden. A tiny fake document; a hand-driven clock; a scripted random.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wireElves, elfDelay, elfSpots, ELF_MIN_MS, ELF_MAX_MS, ELF_PEEK_MS } from '../../public/site.js';

class El {
  constructor({ cls = '', top = 0, width = 0, testId = null, hidden = false } = {}) {
    this.cls = cls.split(' ');
    this.rect = { top, width, height: width ? 40 : 0 };
    this.testId = testId;
    this.hidden = hidden;
    this.attributes = {};
    this.children = [];
    this.parent = null;
    this.style = {};
  }

  getBoundingClientRect() {
    return this.rect;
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

  appendChild(child) {
    if (child.parent) {
      child.parent.children = child.parent.children.filter((item) => item !== child);
    }
    child.parent = this;
    this.children.push(child);
    return child;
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
      return this.all().filter((el) => el.testId === id[1]);
    }
    const classes = selector.split(',').map((part) => part.trim().replace(/^\./, ''));
    return this.all().filter((el) => classes.some((name) => el.cls.includes(name)));
  }
}

function page(spots) {
  const doc = new El();
  const elf = new El({ testId: 'elf', hidden: true });
  for (const spot of spots) {
    doc.appendChild(spot);
  }
  doc.appendChild(elf);
  return { doc, elf };
}

function handClock() {
  const timers = [];
  return {
    timers,
    setTimeout(fn, ms) {
      timers.push({ fn, ms });
      return timers.length;
    },
    next() {
      return timers.shift();
    }
  };
}

const always = (value) => () => value;
const options = (clock, overrides = {}) => ({
  clock,
  random: always(0.5),
  reducedMotion: always(false),
  pageHidden: always(false),
  viewportHeight: always(800),
  ...overrides
});

test('elfDelay spreads the wait over 15 to 30 seconds', () => {
  assert.equal(ELF_MIN_MS, 15000);
  assert.equal(ELF_MAX_MS, 30000);
  assert.equal(elfDelay(always(0)), 15000);
  assert.equal(elfDelay(always(0.5)), 22500);
  assert.equal(elfDelay(always(0.999999)), 29999);
});

test('elfSpots takes the sections whose top edge is on screen below the header', () => {
  const above = new El({ cls: 'page-section', top: 20, width: 400 });
  const shown = new El({ cls: 'page-section', top: 300, width: 400 });
  const below = new El({ cls: 'page-section', top: 790, width: 400 });
  const narrow = new El({ cls: 'page-section', top: 300, width: 80 });
  const row = new El({ cls: 'question-row', top: 400, width: 400 });
  const { doc } = page([above, shown, below, narrow, row]);
  assert.deepEqual(elfSpots(doc, 800), [shown]);
});

test('elfSpots uses the striped question rows on pages with no sections', () => {
  const row = new El({ cls: 'question-row', top: 400, width: 400 });
  const hiddenRow = new El({ cls: 'question-row', top: 0, width: 0, hidden: true });
  const { doc } = page([row, hiddenRow]);
  assert.deepEqual(elfSpots(doc, 800), [row]);
});

test('after the wait, the elf peeks over a section, then ducks back and waits again', () => {
  const section = new El({ cls: 'page-section', top: 300, width: 400 });
  const { doc, elf } = page([section]);
  const clock = handClock();
  wireElves(doc, options(clock));
  assert.equal(clock.timers.length, 1);
  assert.equal(clock.timers[0].ms, 22500);
  assert.equal(elf.hidden, true, 'no elf before the first wait');

  clock.next().fn();
  assert.equal(elf.parent, section, 'the elf moves into the section');
  assert.equal(elf.hidden, false);
  assert.equal(elf.getAttribute('data-peeking'), 'true');
  assert.equal(elf.style.left, '44%');
  assert.equal(clock.timers[0].ms, ELF_PEEK_MS);

  clock.next().fn();
  assert.equal(elf.hidden, true);
  assert.equal(elf.getAttribute('data-peeking'), null);
  assert.equal(clock.timers.length, 1);
  assert.equal(clock.timers[0].ms, 22500, 'and waits 15 to 30 seconds again');
});

test('the elf picks among the sections on screen at random', () => {
  const first = new El({ cls: 'page-section', top: 200, width: 400 });
  const second = new El({ cls: 'page-section', top: 500, width: 400 });
  const { doc, elf } = page([first, second]);
  const clock = handClock();
  wireElves(doc, options(clock, { random: always(0.9) }));
  clock.next().fn();
  assert.equal(elf.parent, second);
  assert.equal(elf.style.left, '73%');
});

test('with no section on screen, or the tab hidden, the elf skips a turn', () => {
  const offscreen = new El({ cls: 'page-section', top: 2000, width: 400 });
  const { doc, elf } = page([offscreen]);
  const clock = handClock();
  wireElves(doc, options(clock));
  clock.next().fn();
  assert.equal(elf.hidden, true);
  assert.equal(clock.timers[0].ms, 22500);

  const section = new El({ cls: 'page-section', top: 300, width: 400 });
  const hiddenTab = page([section]);
  const clock2 = handClock();
  wireElves(hiddenTab.doc, options(clock2, { pageHidden: always(true) }));
  clock2.next().fn();
  assert.equal(hiddenTab.elf.hidden, true);
  assert.equal(clock2.timers[0].ms, 22500);
});

test('under reduced motion, or with no elf on the page, nothing is scheduled', () => {
  const section = new El({ cls: 'page-section', top: 300, width: 400 });
  const { doc } = page([section]);
  const clock = handClock();
  wireElves(doc, options(clock, { reducedMotion: always(true) }));
  assert.equal(clock.timers.length, 0);
  wireElves(new El(), options(clock));
  assert.equal(clock.timers.length, 0);
});
