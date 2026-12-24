// The draw bar's layout in public/site.css (BR4.1, NFR5.1, C-07,
// performance-design.md Layout): fixed only in windows at least 480 px tall,
// with a z-index, bottom padding and scroll padding; stacked under 768 px wide.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const CSS = readFileSync(new URL('../../public/site.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

// Every block that follows `prelude {`, matched by brace depth.
function blocks(prelude) {
  const found = [];
  let from = 0;
  for (;;) {
    const start = CSS.indexOf(prelude, from);
    if (start < 0) {
      return found;
    }
    const open = CSS.indexOf('{', start);
    let depth = 0;
    let index = open;
    for (; index < CSS.length; index += 1) {
      if (CSS[index] === '{') {
        depth += 1;
      } else if (CSS[index] === '}') {
        depth -= 1;
        if (depth === 0) {
          break;
        }
      }
    }
    found.push({ start, end: index + 1, body: CSS.slice(open + 1, index) });
    from = index + 1;
  }
}

// The declarations of `selector { … }` inside `text`, joined.
function rule(text, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const matches = [...text.matchAll(new RegExp(`(^|[}\\s,])${escaped}\\s*\\{([^}]*)\\}`, 'g'))];
  return matches.map((match) => match[2]).join(';');
}

const tall = blocks('@media (min-height: 480px)');

test('the bar is fixed only inside @media (min-height: 480px), at the bottom, with a z-index (BR4.1, NFR5.1)', () => {
  assert.equal(tall.length, 1, 'one min-height: 480px block');
  const fixed = rule(tall[0].body, '.draw-bar');
  assert.match(fixed, /position:\s*fixed/);
  assert.match(fixed, /bottom:\s*0/);
  assert.match(fixed, /z-index:\s*\d+/);
  const outside = CSS.slice(0, tall[0].start) + CSS.slice(tall[0].end);
  // Owner request 2026-12-23: outside it, only the decorative snowfall
  // layers and the mascot are fixed, never a control.
  const fixedOutside = [...outside.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter((match) => /position:\s*fixed/.test(match[2]))
    .flatMap((match) => match[1].split(',').map((part) => part.trim()));
  assert.deepEqual(fixedOutside, ['body::before', 'body::after', '.mascot'], 'nothing but decoration is fixed outside that block');
  assert.match(rule(outside, '.draw-bar'), /position:\s*static/, 'static by default and in short windows');
});

test('inside that block <main> gets bottom padding and the page scroll padding, so nothing hides behind the bar (NFR5.1, WCAG 2.4.11)', () => {
  assert.match(rule(tall[0].body, '.page-main--draw-bar'), /padding-bottom:\s*8rem/);
  assert.match(tall[0].body, /scroll-padding-bottom:\s*8rem/);
});

test('under 768 px wide the bar stacks its text above a full-width button (C-07, A11b)', () => {
  const narrow = blocks('@media (max-width: 767px)').map((block) => block.body).join('\n');
  assert.match(rule(narrow, '.draw-bar'), /flex-direction:\s*column/);
  assert.match(rule(narrow, '.draw-bar .button-primary'), /width:\s*100%/);
});

test('wider, the bar puts the text left and the button right (C-07)', () => {
  const base = rule(CSS.slice(0, tall[0].start), '.draw-bar');
  assert.match(base, /display:\s*flex/);
  assert.match(base, /justify-content:\s*space-between/);
  assert.match(base, /align-items:\s*center/);
});
