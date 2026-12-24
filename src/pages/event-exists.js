// S8 Event already set up (US1.3, BR1.1, FR1.3). Wording from refined
// mockups S8. It names no event and links nowhere, so a stranger learns
// nothing about the running event.
import { html, layout } from './render.js';

export const EVENT_EXISTS_PAGE = layout({
  title: 'An event is already set up',
  today: null, // built once at start: no countdown to go stale
  body: html`<h1>An event is already set up</h1>
<p data-testid="event-exists">Only one event can run at a time. If you're the organizer, open your organizer link.</p>`
});
