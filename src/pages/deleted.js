// The leftover-backups page /deleted/{token} (BR5.1, Q3, NFR2.6). Shows
// file names only, never data.
import { html, layout } from './render.js';

export function renderDeleted({ fileNames }) {
  const body = html`<h1>The event was deleted.</h1>
<p>These backup files couldn't be removed. Delete them by hand:</p>
<ul class="leftover-files" data-testid="leftover-files">
${fileNames.map((file) => html`<li class="leftover-file">${file}</li>`)}
</ul>`;
  return layout({ title: 'The event was deleted', body });
}
