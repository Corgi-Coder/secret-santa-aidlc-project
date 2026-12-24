// Peeking elves (owner request 2026-12-24): every page carries one hidden,
// drawn elf for site.js to move; the styles keep it decorative and clip it
// so it rises from behind a striped edge, with its motion only when people
// have not asked for less motion.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { layout } from '../../src/pages/render.js';

const css = readFileSync(new URL('../../public/site.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const rule = (selector) => {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = css.match(new RegExp(`(?:^|\\n|,\\s*)${escaped}\\s*(?:,[^{]*)?\\{([^}]*)\\}`));
  return match ? match[1] : '';
};

test('every page has one hidden elf, drawn inline and hidden from screen readers', () => {
  const page = layout({ title: 'T', body: '<p>x</p>', today: null });
  const elves = page.match(/<div class="elf-window" aria-hidden="true" data-testid="elf" hidden>/g) ?? [];
  assert.equal(elves.length, 1);
  const elf = page.slice(page.indexOf('data-testid="elf"'));
  assert.match(elf, /^[^]*?<svg class="elf" viewBox="0 -6 48 50" focusable="false">/);
  for (const part of ['elf-hat', 'elf-pompom', 'elf-band', 'elf-face', 'elf-eye', 'elf-hand']) {
    assert.ok(elf.includes(`class="${part}"`), `missing ${part}`);
  }
  assert.ok(page.indexOf('data-testid="elf"') > page.indexOf('</main>'), 'after the main content');
});

test('the elf window is decorative, clipped and placed on a striped edge', () => {
  const window = rule('.elf-window');
  assert.match(window, /position:\s*absolute/);
  assert.match(window, /bottom:\s*100%/);
  assert.match(window, /overflow:\s*hidden/);
  assert.match(window, /pointer-events:\s*none/);
  assert.match(rule('.page-section'), /position:\s*relative/);
  assert.match(rule('.question-row'), /position:\s*relative/);
  assert.match(rule('.elf'), /transform:\s*translateY\(100%\)/, 'tucked out of sight until it peeks');
});

test('the peek animation runs only inside the no-preference motion block', () => {
  const start = css.indexOf('@media (prefers-reduced-motion: no-preference)');
  assert.ok(start >= 0);
  const motion = css.slice(start);
  assert.match(motion, /@keyframes elf-peek/);
  assert.match(motion, /\.elf-window\[data-peeking\] \.elf\s*\{[^}]*animation:\s*elf-peek/);
  assert.equal(css.slice(0, start).includes('elf-peek'), false);
});
