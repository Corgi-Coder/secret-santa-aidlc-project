// Guests block: joining, answers and removal (contract C2 guests, BR3.x).
// Owns the guest and answer tables.
import { makeUniqueToken } from './access.js';
import { validateJoinInput } from '../logic/validate.js';

export const EMAIL_TAKEN_MESSAGE =
  'This email has already joined. Use your personal link, or ask the organizer to send it again.'; // BR3.5
export const JOIN_CLOSED_MESSAGE =
  'The draw has started, so joining is closed. Already joined? Open your personal link to see your match.'; // BR1.5

function toGuest(row) {
  return {
    guestId: row.guest_id,
    name: row.name,
    email: row.email,
    isOrganizer: row.is_organizer === 1,
    joinedAt: row.joined_at
  };
}

export function createGuestsBlock({ store, random, now, event, access }) {
  const guestIdTaken = (id) => store.get('SELECT 1 AS taken FROM guest WHERE guest_id = ?', id) !== undefined;
  const answerIdTaken = (id) => store.get('SELECT 1 AS taken FROM answer WHERE answer_id = ?', id) !== undefined;
  const drawnRefusal = () => ({ kind: 'not-allowed', reason: 'drawn', message: JOIN_CLOSED_MESSAGE });
  const getGuest = (guestId) => {
    const row = store.get('SELECT * FROM guest WHERE guest_id = ?', guestId);
    return row ? toGuest(row) : null;
  };

  return {
    getGuest,

    // BR3.4: guest, answers and personal secret in the caller's transaction.
    join(input) {
      const current = event.getEvent();
      if (!current) {
        return { kind: 'not-found' };
      }
      if (current.status === 'drawn') {
        return drawnRefusal(); // BR1.5: refused first, whatever the input
      }
      const questions = event.listQuestions();
      const checked = validateJoinInput(input, questions); // BR3.1-BR3.3
      if (!checked.ok) {
        return { kind: 'invalid', fields: checked.errors };
      }
      const { name, email, emailKey, answers } = checked.value;
      if (store.get('SELECT 1 AS taken FROM guest WHERE email_key = ?', emailKey)) {
        return { kind: 'not-allowed', reason: 'email-taken', message: EMAIL_TAKEN_MESSAGE }; // BR3.5
      }
      const guestId = makeUniqueToken(random, guestIdTaken);
      store.run(
        'INSERT INTO guest (guest_id, event_id, name, email, email_key, is_organizer, joined_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        guestId,
        current.eventId,
        name,
        email,
        emailKey,
        0,
        now()
      );
      for (const question of questions) {
        // A blank optional answer is stored as empty text (entities.md).
        store.run(
          'INSERT INTO answer (answer_id, guest_id, question_id, text) VALUES (?, ?, ?, ?)',
          makeUniqueToken(random, answerIdTaken),
          guestId,
          question.questionId,
          answers[question.questionId]
        );
      }
      const personalSecret = access.createPersonalSecret(guestId);
      return { kind: 'ok', guest: getGuest(guestId), personalSecret };
    },

    countGuests() {
      return store.get('SELECT COUNT(*) AS n FROM guest').n;
    },

    // Organizer page and draw only; never answers.
    listGuests() {
      return store
        .all('SELECT guest_id, name, email, is_organizer FROM guest ORDER BY joined_at, rowid')
        .map((row) => ({
          guestId: row.guest_id,
          name: row.name,
          email: row.email,
          isOrganizer: row.is_organizer === 1
        }));
    },

    // Answers in question order.
    getAnswers(guestId) {
      return store
        .all(
          'SELECT a.question_id, a.text FROM answer a JOIN question q ON q.question_id = a.question_id WHERE a.guest_id = ? ORDER BY q.position',
          guestId
        )
        .map((row) => ({ questionId: row.question_id, text: row.text }));
    },

    // BR3.6: answers, guest and secret go together; refused once drawn.
    removeGuest(guestId) {
      if (event.isDrawn()) {
        return drawnRefusal();
      }
      if (!store.get('SELECT 1 AS found FROM guest WHERE guest_id = ?', guestId)) {
        return { kind: 'not-found' };
      }
      store.run('DELETE FROM answer WHERE guest_id = ?', guestId);
      store.run('DELETE FROM guest WHERE guest_id = ?', guestId);
      access.revokePersonalSecret(guestId); // BR2.6
      return { kind: 'ok' };
    }
  };
}
