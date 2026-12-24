// "Lost a link?" in public/site.css (NFR5.1; performance-design.md "Small
// screens and zoom"). Revision 2: the picker's row and alert styles are gone;
// the numbered link list reuses the question cards and fits 320 px.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const CSS = readFileSync(new URL('../../public/site.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

// Every `selector-list { … }` whose selector list mentions `fragment`.
function rulesMentioning(fragment) {
  return [...CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter((match) => match[1].includes(fragment))
    .map((match) => ({ selectors: match[1].trim(), body: match[2] }));
}

test('the picker\'s .lost-link-row and alert styles are removed (BR1.1)', () => {
  assert.ok(!CSS.includes('.lost-link-row'));
  assert.ok(!CSS.includes('.lost-link-message'));
});

// Changed 2026-12-23 after the real-browser check: the ol's own markers did
// not show on card rows, so each row carries a .question-number column.
test('each row is a two-column card: its number, then the name and link (BR1.1, Q5, NFR5.1)', () => {
  const row = rulesMentioning('.guest-link-row').map((item) => item.body).join(';');
  assert.match(row, /display:\s*grid/);
  assert.match(row, /grid-template-columns:\s*auto\s+minmax\(0,\s*1fr\)/);
  assert.match(row, /grid-column:\s*2/);
});

test('no .guest-link-list rule sets a fixed width wider than 320 px (NFR5.1)', () => {
  const rules = [...rulesMentioning('.guest-link-list'), ...rulesMentioning('.guest-link-row'), ...rulesMentioning('.guest-link-name')];
  assert.ok(rules.length >= 2, 'the list has its own rules');
  for (const { selectors, body } of rules) {
    for (const match of body.matchAll(/(?:^|;|\s)((?:min-)?width)\s*:\s*(\d+(?:\.\d+)?)(px|rem|em)/g)) {
      const px = Number(match[2]) * (match[3] === 'px' ? 1 : 16);
      assert.ok(px <= 320, `${selectors} ${match[1]}: ${match[2]}${match[3]}`);
    }
  }
});

test('the warning above the list is styled, and the row\'s name line keeps long text wrapping (NFR5.1)', () => {
  assert.ok(rulesMentioning('.lost-link-warning').length >= 1);
  const name = rulesMentioning('.guest-link-name').map((item) => item.body).join(';');
  assert.ok(!/white-space:\s*nowrap/.test(name), 'names and emails wrap');
});
