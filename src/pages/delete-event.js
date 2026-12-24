// Delete the event (US6.3, W6, BR5.1): the plain confirmation page for
// browsers without scripts, and the delete handler. Order (U2
// reliability-design.md "Delete event sequence"): one transaction in
// foreign-key order, then compaction outside it, then the backup copies.
import { html, layout, plural } from './render.js';
import { removeBackupCopies } from '../backup-clean.js';

// BR5.1: the C-04 wording, naming the number of guests.
export function deleteEventText(guestCount) {
  return `This removes ${plural(guestCount, 'guest', 'guests')}, their answers, the questions, the draw and every link. It can't be undone.`;
}

export function renderDeleteConfirm({ event, guestCount, organizerPath }) {
  const body = html`<h1>Delete this event?</h1>
<p data-testid="delete-event-text">${deleteEventText(guestCount)}</p>
<form method="post" action="${organizerPath}/delete" data-testid="delete-event-form">
<div class="dialog-actions">
<a class="button-secondary" href="${organizerPath}" data-testid="delete-event-cancel">Cancel</a>
<button type="submit" class="button-primary" data-testid="delete-event-confirm">Delete event</button>
</div>
</form>`;
  return layout({ title: 'Delete this event?', eventName: event.name, eventDate: event.eventDate, body });
}

const errorCode = (error) => error?.code ?? error?.constructor?.name ?? 'unknown';

// Answers { kind: 'not-found' } when the secret no longer opens the event
// (a second delete, NFR10.2), or { kind: 'ok', leftover: [file names] }.
export function createDeleteEvent({ store, event, guests, draw, access, settings, log, removeCopies = removeBackupCopies }) {
  return function deleteEverything(secret) {
    const deleted = store.inTransaction(() => {
      if (access.resolve(secret)?.kind !== 'organizer') {
        return false; // re-checked under the write lock
      }
      draw.clearAll(); // NFR7.3: matches,
      guests.clearAll(); // answers, then guests,
      access.clearAll(); // link secrets and removed markers,
      event.deleteEvent(); // questions, then the event.
      return true;
    });
    if (!deleted) {
      return { kind: 'not-found' };
    }
    // NFR8.1: a compaction failure never undoes the delete; it is logged and
    // retried at the next start, and the copies are still removed.
    const compacted = store.compact();
    if (!compacted.ok) {
      log.notice('delete-compact-failed', { step: compacted.step, error: errorCode(compacted.error) });
    }
    const { leftover } = removeCopies(settings.backupDir); // NFR7.4, NFR7.5
    for (const { file, code } of leftover) {
      log.notice('backup-not-removed', { file, error: code }); // NFR11.2: the name only
    }
    return { kind: 'ok', leftover: leftover.map((item) => item.file) };
  };
}
