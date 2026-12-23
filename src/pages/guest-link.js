// "<name>'s personal link" (US6.1; BR1.3, BR1.4). The wording is shared by
// the S2 dialog (public/site.js mirrors it) and the no-script page built
// here. Name and link are always inserted as plain text (NFR3.1).
import { html, layout, copyLink } from './render.js';

// BR1.3 (new wording, rules.md): the alert texts in "Lost a link?".
export const NOT_IN_EVENT_MESSAGE = 'That guest is no longer in the event. Reload the page to see who has joined.';
export const LINK_FAILED_MESSAGE = "Couldn't get the link. Try again.";

// BR1.3: the dialog's and the page's heading and warning.
export const personalLinkTitle = (name) => `${name}'s personal link`;
export const personalLinkWarning = (name) =>
  `Send this only to ${name}. If you open it yourself, you'll see who ${name} is buying for.`;

// BR1.4: the page the picker's GET form opens with scripts off. Copy works
// only with scripts (C-02); "Back to the organizer page" returns to S2.
export function renderGuestLink({ event, name, link, organizerPath }) {
  const body = html`<h1 data-testid="guest-link-heading">${personalLinkTitle(name)}</h1>
${copyLink({ id: 'guest-link', label: 'Personal link', value: link, testId: 'guest-link' })}
<p data-testid="guest-link-warning">${personalLinkWarning(name)}</p>
<p><a href="${organizerPath}" data-testid="back-to-organizer">Back to the organizer page</a></p>`;
  return layout({ title: personalLinkTitle(name), eventName: event.name, body });
}
