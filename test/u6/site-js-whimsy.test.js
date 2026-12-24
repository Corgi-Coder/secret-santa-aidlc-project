// public/site.js whimsical touches (owner request 2026-12-23): the wrapped
// gift on S6 and the snowman that waves when someone joins. A tiny fake
// document holding only what these parts use; a hand-driven clock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wireUnwrap, waveMascot, UNWRAP_MS, MASCOT_WAVE_MS } from '../../public/site.js';

class El {
  constructor(attributes = {}, children = []) {
    this.attributes = { ...attributes };
    this.hidden = 'hidden' in attributes;
    this.checked = false;
    this.listeners = {};
    this.children = children;
    this.focused = false;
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
    const id = selector.match(/^\[data-testid="([\w-]+)"\]$/);
    if (id) {
      return this.all().find((el) => el.getAttribute('data-testid') === id[1]) ?? null;
    }
    if (selector.startsWith('.')) {
      return this.all().find((el) => (el.getAttribute('class') ?? '').split(' ').includes(selector.slice(1))) ?? null;
    }
    return this.all().find((el) => el.tag === selector) ?? null;
  }
}

function matchPage() {
  const button = new El({ 'data-testid': 'unwrap-button' });
  const toggle = new El({ 'data-testid': 'jingle-toggle' });
  const unwrap = new El({ 'data-testid': 'unwrap', hidden: '' }, [button, toggle]);
  const heading = new El({ tabindex: '-1' });
  heading.tag = 'h1';
  const reveal = new El({ 'data-testid': 'match-reveal' }, [heading]);
  return { doc: new El({}, [unwrap, reveal]), button, toggle, unwrap, reveal, heading };
}

function handClock() {
  const timers = [];
  return {
    timers,
    setTimeout(fn, ms) {
      timers.push({ fn, ms });
      return timers.length;
    },
    run() {
      while (timers.length) {
        timers.shift().fn();
      }
    }
  };
}

const quiet = () => ({ plays: 0, play() { this.plays += 1; } });

test('with scripts on, the gift shows and the match waits behind it', () => {
  const page = matchPage();
  wireUnwrap(page.doc, { clock: handClock(), reducedMotion: () => false, audio: quiet() });
  assert.equal(page.unwrap.hidden, false);
  assert.equal(page.reveal.hidden, true);
});

test('unwrapping opens the lid, then shows the match and moves focus to its heading', () => {
  const page = matchPage();
  const clock = handClock();
  const audio = quiet();
  wireUnwrap(page.doc, { clock, reducedMotion: () => false, audio });
  page.button.click();
  assert.equal(page.button.getAttribute('data-opening'), 'true');
  assert.equal(page.reveal.hidden, true, 'the match waits for the lid');
  assert.equal(clock.timers[0].ms, UNWRAP_MS);
  page.button.click();
  assert.equal(clock.timers.length, 1, 'a second click does nothing');
  clock.run();
  assert.equal(page.unwrap.hidden, true);
  assert.equal(page.reveal.hidden, false);
  assert.equal(page.reveal.getAttribute('data-revealed'), 'true');
  assert.equal(page.heading.focused, true);
  assert.equal(audio.plays, 0, 'no jingle unless asked for');
});

test('the jingle plays on unwrap only when its box is ticked', () => {
  const page = matchPage();
  const audio = quiet();
  wireUnwrap(page.doc, { clock: handClock(), reducedMotion: () => false, audio });
  page.toggle.checked = true;
  page.button.click();
  assert.equal(audio.plays, 1);
});

test('with reduced motion the match shows at once', () => {
  const page = matchPage();
  const clock = handClock();
  wireUnwrap(page.doc, { clock, reducedMotion: () => true, audio: quiet() });
  page.button.click();
  assert.equal(clock.timers[0].ms, 0);
});

test('pages without the gift are left alone', () => {
  const doc = new El({}, []);
  assert.doesNotThrow(() => wireUnwrap(doc, { clock: handClock(), reducedMotion: () => false, audio: quiet() }));
});

test('the mascot waves for a while, once at a time, then rests', () => {
  const mascot = new El({ class: 'mascot' });
  const doc = new El({}, [mascot]);
  const clock = handClock();
  waveMascot(doc, clock);
  assert.equal(mascot.getAttribute('data-waving'), 'true');
  assert.equal(clock.timers[0].ms, MASCOT_WAVE_MS);
  waveMascot(doc, clock);
  assert.equal(clock.timers.length, 1, 'already waving');
  clock.run();
  assert.equal(mascot.hasAttribute('data-waving'), false);
  assert.doesNotThrow(() => waveMascot(new El({}, []), clock), 'no mascot, no wave');
});
