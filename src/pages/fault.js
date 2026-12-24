// The plain fault page (BR5.7, NFR11.4) and the page for a request body
// that is too large (NFR9.2). Neither shows any detail of the error.
import { html, layout } from './render.js';

export function renderFault({ requestId }) {
  return layout({
    title: 'Something went wrong',
    body: html`<h1>Something went wrong. Try again.</h1>
<p class="reference">Reference: ${requestId}</p>`
  });
}

export const TOO_LARGE_PAGE = layout({
  title: 'Too much was sent',
  today: null, // built once at start: no countdown to go stale
  body: html`<h1>Error: Too much text was sent, so nothing was saved.</h1>
<p>Go back, shorten what you typed and try again.</p>`
});
