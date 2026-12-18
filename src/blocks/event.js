// Event block: the one event, its status and its questions (contract C2
// event, BR1.x). Owns the event and question tables.
import { makeToken } from './access.js';
import { validateEventInput } from '../logic/validate.js';

export const EVENT_EXISTS_MESSAGE = 'An event is already set up.'; // BR1.3
export const DRAW_STARTED_MESSAGE = 'The draw has started.'; // BR5.8

function toEvent(row) {
  return {
    eventId: row.event_id,
    name: row.name,
    giftExpectations: row.gift_expectations,
    organizerTakesPart: row.organizer_takes_part === 1,
    status: row.status,
    createdAt: row.created_at
  };
}

export function createEventBlock({ store, random, now }) {
  const getEvent = () => {
    const row = store.get('SELECT * FROM event');
    return row ? toEvent(row) : null;
  };

  return {
    getEvent,

    // BR1.3: call inside the request's transaction, so the existence check
    // and the insert see the same state.
    createEvent(input) {
      const checked = validateEventInput(input); // BR1.1, BR1.2
      if (!checked.ok) {
        return { kind: 'invalid', fields: checked.errors };
      }
      if (getEvent()) {
        return { kind: 'not-allowed', reason: 'event-exists', message: EVENT_EXISTS_MESSAGE };
      }
      const { name, giftExpectations, organizerTakesPart } = checked.value;
      const eventId = makeToken(random); // BR2.1; no other event exists to clash with
      store.run(
        'INSERT INTO event (event_id, name, gift_expectations, organizer_takes_part, status, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        eventId,
        name,
        giftExpectations,
        organizerTakesPart ? 1 : 0,
        'open',
        now()
      );
      return { kind: 'ok', event: getEvent() };
    },

    isDrawn() {
      return getEvent()?.status === 'drawn';
    },

    // BR1.4: open to drawn once, never back.
    lock() {
      const event = getEvent();
      if (!event) {
        return { kind: 'not-found' };
      }
      if (event.status === 'drawn') {
        return { kind: 'not-allowed', reason: 'already-drawn', message: DRAW_STARTED_MESSAGE };
      }
      store.run("UPDATE event SET status = 'drawn' WHERE event_id = ?", event.eventId);
      return { kind: 'ok' };
    },

    listQuestions() {
      return store
        .all('SELECT question_id, text, required, position FROM question ORDER BY position')
        .map((row) => ({
          questionId: row.question_id,
          text: row.text,
          required: row.required === 1,
          position: row.position
        }));
    }
  };
}
