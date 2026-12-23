// The "Lost a link?" picker row in public/site.css (NFR5.1;
// performance-design.md "Small screens and zoom"): a row on wide screens,
// stacked at full width under 768 px; the empty alert takes no room.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const CSS = readFileSync(new URL('../../public/site.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

// The body of every block that follows `prelude {`, matched by brace depth.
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
    found.push(CSS.slice(open + 1, index));
    from = index + 1;
  }
}

// The declarations of `selector { … }` inside `text`, joined.
function rule(text, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return [...text.matchAll(new RegExp(`(^|[}\\s,])${escaped}\\s*\\{([^}]*)\\}`, 'g'))].map((match) => match[2]).join(';');
}

const outsideMedia = CSS.replace(/@media[^{]*\{(?:[^{}]*\{[^}]*\})*[^{}]*\}/g, '');

test('wide screens: the picker row is a wrapping flex row (C-06)', () => {
  const row = rule(outsideMedia, '.lost-link-row');
  assert.match(row, /display:\s*flex/);
  assert.match(row, /flex-wrap:\s*wrap/);
});

test('under 768 px the row stacks and its select and button take the full width (NFR5.1)', () => {
  const narrow = blocks('@media (max-width: 767px)').join('\n');
  assert.match(rule(narrow, '.lost-link-row'), /flex-direction:\s*column/);
  assert.match(rule(narrow, '.lost-link-row select'), /width:\s*100%/);
  assert.match(rule(narrow, '.lost-link-row button'), /width:\s*100%/);
});

test('the empty alert region takes no room until it has text', () => {
  assert.match(rule(outsideMedia, '.lost-link-message:empty'), /display:\s*none/);
});
