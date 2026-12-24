// Shared test helpers for U4 (NFR12.1). Re-exports U3's helpers and adds the
// draw address, a draw post as the page's own form sends it, the match count
// and the no-pairing check (security-design.md Pattern 3).
import assert from 'node:assert/strict';

export {
  startTestApp,
  seedGuests,
  saveJson,
  postForm,
  joinAs,
  fixedRandom,
  seedQuestions,
  rawRequest,
  valueOf,
  createEventVia,
  currentEventId,
  organizerPath,
  organizerUrl,
  secretOf,
  snapshot,
  decode,
  TEST_BASE_URL
} from '../u3/helpers.js';

import { organizerUrl, postForm, decode } from '../u3/helpers.js';

// The draw address of the stored event: /o/{organizerSecret}/draw.
export const drawUrl = (app) => `${organizerUrl(app)}/draw`;

// A draw post as the browser sends it from S2 or the confirmation page:
// Sec-Fetch-Site same-origin and, under no-referrer, Origin null (U3
// postForm). `headers` overrides them, for example for a cross-site post.
export const postDraw = (app, headers = {}, form = {}) => postForm(drawUrl(app), form, headers);

// How many match rows exist.
export const matchCount = (app) => app.store.get('SELECT COUNT(*) AS n FROM "match"').n;

const PAIRING_WORDS = ['buys for', 'gives to', '→', 'buying'];

// U5 revision 2 (Q5 = A): S2's one fixed warning above the link list. It
// says "… who they're buying for." by design and names no guest, so the
// no-pairing check sets aside exactly this paragraph and nothing else.
const LOST_LINK_WARNING =
  '<p class="lost-link-warning" data-testid="lost-link-warning">Send each link only to that guest. If you open one yourself, you\'ll see who they\'re buying for.</p>';

// NFR1.1 (security-design.md Pattern 3): no "buying for", no match test id,
// and no list item, paragraph or table row that holds a pairing word and two
// guest names.
export function assertNoPairings(html, names) {
  const page = decode(html).replace(LOST_LINK_WARNING, '');
  assert.ok(!page.includes('buying for'), 'no "buying for" on the page');
  assert.ok(!page.includes('data-testid="match'), 'no match test id on the page');
  const elements = page.match(/<(li|p|tr)\b[^>]*>[\s\S]*?<\/\1>/g) ?? [];
  for (const element of elements) {
    if (!PAIRING_WORDS.some((word) => element.includes(word))) {
      continue;
    }
    for (const name of names) {
      if (!element.includes(name)) {
        continue;
      }
      const others = names.filter((other) => other !== name && element.includes(other));
      assert.deepEqual(others, [], `a pairing for ${name} in: ${element}`);
    }
  }
}
