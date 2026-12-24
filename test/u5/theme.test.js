// The holiday theme in public/site.css (U5 revision 2: BR6.1, NFR4.1,
// NFR4.2; performance-design.md "Holiday theme"). Deep red and pine green,
// a candy-stripe band drawn as a background layer on the header and cards,
// marks before headings that screen readers skip, AA contrast, nothing that
// moves and nothing loaded from outside. The style sheet is read as text.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { startTestApp } from './helpers.js';

const CSS = readFileSync(new URL('../../public/site.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const CSP = "default-src 'self'; script-src 'self'; style-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";

// The declarations of every top-level `selector { … }` whose selector list
// holds `selector` exactly, joined (media blocks included).
function rule(selector) {
  const found = [];
  for (const match of CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selectors = match[1].split(',').map((part) => part.trim());
    if (selectors.includes(selector)) {
      found.push(match[2]);
    }
  }
  return found.join(';');
}

// :root's custom properties, with var(--x) resolved.
function variables() {
  const root = rule(':root');
  const values = Object.fromEntries([...root.matchAll(/(--[\w-]+)\s*:\s*([^;]+)/g)].map((match) => [match[1], match[2].trim()]));
  const resolve = (value, depth = 0) => {
    const reference = value.match(/^var\((--[\w-]+)\)$/);
    return reference && depth < 5 ? resolve(values[reference[1]], depth + 1) : value;
  };
  return Object.fromEntries(Object.keys(values).map((key) => [key, resolve(values[key])]));
}

// WCAG 2.1 relative luminance and contrast ratio for #rrggbb.
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

const vars = variables();

test('the theme colors are defined: red, green, stripe white and the snow page tint (BR6.1)', () => {
  assert.equal(vars['--color-red'], '#a4161a');
  assert.equal(vars['--color-green'], '#1b5e3a');
  assert.equal(vars['--color-stripe-light'], '#ffffff');
  assert.equal(vars['--color-snow'], '#f3f7f4');
  assert.equal(vars['--color-bg'], vars['--color-snow'], 'the page tint replaces the cream background');
  for (const [name, value] of Object.entries(vars).filter(([key]) => key.startsWith('--color-'))) {
    assert.match(value, /^#[0-9a-f]{6}$/, `${name} is a plain hex color`);
  }
});

test('text and accent colors reach 4.5:1 on the page tint and on cards (BR6.1, NFR4.1)', () => {
  for (const text of ['--color-text', '--color-text-muted', '--color-red', '--color-green']) {
    for (const background of ['--color-snow', '--color-surface']) {
      const value = ratio(vars[text], vars[background]);
      assert.ok(value >= 4.5, `${text} on ${background}: ${value.toFixed(2)}`);
    }
  }
  for (const background of ['--color-red', '--color-green']) {
    const value = ratio(vars['--color-on-red'], vars[background]);
    assert.ok(value >= 4.5, `--color-on-red on ${background}: ${value.toFixed(2)}`);
  }
});

test('the red stripe against white and the green focus outline reach 3:1 (BR6.1, NFR4.1)', () => {
  assert.ok(ratio(vars['--color-red'], vars['--color-stripe-light']) >= 3, 'stripe');
  for (const background of ['--color-snow', '--color-surface']) {
    assert.ok(ratio(vars['--color-green'], vars[background]) >= 3, `focus on ${background}`);
  }
  assert.match(rule(':focus-visible'), /outline:\s*3px solid var\(--color-green\)/, 'the focus outline stays');
});

test('headings, links and buttons use the red and green (BR6.1)', () => {
  assert.match(rule('h1'), /color:\s*var\(--color-red\)/);
  assert.match(rule('h2'), /color:\s*var\(--color-green\)/);
  assert.match(rule('a'), /color:\s*var\(--color-green\)/);
  assert.match(rule('.button-primary'), /background:\s*var\(--color-red\)/);
  assert.match(rule('.button-secondary'), /color:\s*var\(--color-green\)/);
});

test('nothing moves and nothing is loaded from outside: no url(, @import, @keyframes, animation or transition (BR6.1, NFR4.2)', () => {
  for (const banned of ['url(', '@import', '@keyframes', 'animation', 'transition', 'border-image', '@font-face']) {
    assert.ok(!CSS.includes(banned), `no ${banned}`);
  }
});

test('h1 and section h2 get a gift and a snowflake mark with empty alternative text (BR6.1, NFR4.1)', () => {
  assert.match(rule('h1::before'), /content:\s*"\\1F381"\s*\/\s*""/);
  assert.match(rule('.page-section > h2::before'), /content:\s*"\\2744"\s*\/\s*""/);
  assert.match(rule('.who-joined > h2::before'), /content:\s*"\\2744"\s*\/\s*""/, 'Who has joined is wrapped for the live update');
  assert.match(rule('h1::before'), /color:\s*var\(--color-green\)/);
});

test('the header and each card have the candy stripe as a background layer and keep their rounded corners (BR6.1, R-01)', () => {
  const stripe = /background:\s*repeating-linear-gradient\(45deg,\s*var\(--color-red\) 0 8px,\s*var\(--color-stripe-light\) 8px 16px\)\s*top\s*\/\s*100% 6px no-repeat,\s*var\(--color-[\w-]+\)/;
  for (const selector of ['.site-header', '.page-section', '.question-row', '.confirm-dialog']) {
    assert.match(rule(selector), stripe, selector);
  }
  assert.match(rule('.site-header'), /no-repeat,\s*var\(--color-red\)/, 'the header keeps its red behind the stripe');
  for (const selector of ['.page-section', '.question-row', '.confirm-dialog']) {
    assert.match(rule(selector), /border-radius:\s*var\(--radius\)/, `${selector} keeps its border-radius`);
    assert.match(rule(selector), /padding-top:\s*calc\([^)]*6px\)|padding:\s*calc\([^)]*6px\)/, `${selector} makes room for the 6 px band`);
  }
});

test('a page\'s CSP is unchanged by the theme (NFR4.2)', async () => {
  const app = await startTestApp();
  try {
    const response = await fetch(`${app.mainUrl}/`);
    assert.equal(response.headers.get('content-security-policy'), CSP);
    const css = await fetch(`${app.mainUrl}/site.css`);
    assert.equal(css.status, 200);
    assert.ok((await css.text()).includes('repeating-linear-gradient'), 'the served sheet has the theme');
  } finally {
    await app.close();
  }
});
