// S7a: one page for every unknown, mistyped or wrong-kind link (BR2.3,
// US6.4). It depends on nothing from the request or the store, so it is
// identical byte for byte in every case.
import { html, layout } from './render.js';

export const NOT_FOUND_PAGE = layout({
  title: 'Link not found',
  today: null, // built once at start: no countdown to go stale
  body: html`<h1>We couldn't find that link.</h1>
<p>Check it was copied in full, or ask the organizer.</p>`
});
