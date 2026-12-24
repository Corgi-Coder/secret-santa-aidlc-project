// Guests block: joining, answers and removal (contract C2 guests, BR3.x).
// Owns the guest and answer tables. Owner request 2026-12-24: every query is
// limited to `scope.eventId` (src/scope.js), and an email is unique within
// its event only.
import { makeUniqueToken } from './access.js';
import { validateJoinInput, validateField, emailKey } from '../logic/validate.js';
import { parseFieldName } from '../logic/entry.js';
import { unansweredRequiredFrom, countMissingRequiredFrom } from '../logic/questions.js';
import { LOCKED_MESSAGE } from './event.js';

export const EMAIL_TAKEN_MESSAGE =
  'This email has already joined. Use your personal link, or ask the organizer to send it again.'; // BR3.5
export const JOIN_CLOSED_MESSAGE =
  'The draw has started, so joining is closed. Already joined? Open your personal link to see your match.'; // BR1.5
export const MAX_GUESTS = 20; // U3 BR1.3, FR3.5: the organizer included
export const FULL_MESSAGE = 'This event is full (20 people).'; // U3 BR1.3
export const NOT_SAVED_TAKEN_MESSAGE = 'Not saved: This email has already joined.'; // U3 BR2.3
export const NOT_SAVED_LOCKED_MESSAGE = `Not saved: ${LOCKED_MESSAGE}`; // U3 BR2.5

// U3 BR2.2: "Not saved: " plus the S3 message without its "Error: ".
const notSaved = (message) => `Not saved: ${message.replace(/^Error: /, '')}`;

function toGuest(row) {
  return {
    guestId: row.guest_id,
    name: row.name,
    email: row.email,
    isOrganizer: row.is_organizer === 1,
    joinedAt: row.joined_at
  };
}

export function createGuestsBlock({ store, random, now, event, access, scope = { eventId: null } }) {
  const guestIdTaken = (id) => store.get('SELECT 1 AS taken FROM guest WHERE guest_id = ?', id) !== undefined;
  const answerIdTaken = (id) => store.get('SELECT 1 AS taken FROM answer WHERE answer_id = ?', id) !== undefined;
  const drawnRefusal = () => ({ kind: 'not-allowed', reason: 'drawn', message: JOIN_CLOSED_MESSAGE });
  const getGuest = (guestId) => {
    const row = store.get('SELECT * FROM guest WHERE guest_id = ?2 AND (?1 IS NULL OR event_id = ?1)', scope.eventId, guestId);
    return row ? toGuest(row) : null;
  };

  const organizerGuest = () => {
    const row = store.get('SELECT * FROM guest WHERE is_organizer = 1 AND (?1 IS NULL OR event_id = ?1)', scope.eventId);
    return row ? toGuest(row) : null;
  };

  const countGuests = () => store.get('SELECT COUNT(*) AS n FROM guest WHERE (?1 IS NULL OR event_id = ?1)', scope.eventId).n;

  // U3 BR2.5: changes to an entry need an open event and the guest.
  const entryRefusal = (guestId) => {
    const current = event.getEvent();
    if (!current) {
      return { kind: 'not-found' };
    }
    if (current.status === 'drawn') {
      return { kind: 'not-allowed', reason: 'drawn', message: NOT_SAVED_LOCKED_MESSAGE };
    }
    return getGuest(guestId) ? null : { kind: 'not-found' };
  };

  // U3 BR2.2, BR2.3, NFR7.4: checks and stores one field. The field name is
  // a lookup key only (NFR3.2).
  const writeField = (guestId, field, value) => {
    const target = parseFieldName(field, event.listQuestions());
    if (!target) {
      return { kind: 'not-found' };
    }
    const checked = validateField(target.kind, value, target.question);
    if (!checked.ok) {
      return { kind: 'invalid', fields: [{ field, message: notSaved(checked.message) }] };
    }
    if (target.kind === 'name') {
      store.run('UPDATE guest SET name = ? WHERE guest_id = ?', checked.value, guestId);
    } else if (target.kind === 'email') {
      const key = emailKey(checked.value);
      if (store.get('SELECT 1 AS taken FROM guest WHERE email_key = ?1 AND guest_id <> ?2 AND event_id = (SELECT event_id FROM guest WHERE guest_id = ?2)', key, guestId)) {
        return { kind: 'not-allowed', reason: 'email-taken', message: NOT_SAVED_TAKEN_MESSAGE }; // BR2.3
      }
      store.run('UPDATE guest SET email = ?, email_key = ? WHERE guest_id = ?', checked.value, key, guestId);
    } else {
      // NFR7.4: the unique (guest_id, question_id) pair keeps one row.
      store.run(
        'INSERT INTO answer (answer_id, guest_id, question_id, text) VALUES (?, ?, ?, ?) ON CONFLICT (guest_id, question_id) DO UPDATE SET text = excluded.text',
        makeUniqueToken(random, answerIdTaken),
        guestId,
        target.questionId,
        checked.value
      );
    }
    return { kind: 'ok', value: checked.value };
  };

  return {
    getGuest,
    organizerGuest, // U2 BR4.2, BR4.3

    // BR3.4: guest, answers and personal secret in the caller's transaction.
    // U2 BR4.2, ADR-006: `asOrganizer` marks the organizer's own Guest; only
    // one can exist.
    join(input, { asOrganizer = false } = {}) {
      const current = event.getEvent();
      if (!current) {
        return { kind: 'not-found' };
      }
      if (current.status === 'drawn') {
        return drawnRefusal(); // BR1.5: refused first, whatever the input
      }
      if (countGuests() >= MAX_GUESTS) {
        return { kind: 'not-allowed', reason: 'full', message: FULL_MESSAGE }; // U3 BR1.3: before the field rules
      }
      if (asOrganizer && organizerGuest()) {
        return { kind: 'not-allowed', reason: 'organizer-joined' }; // NFR10.3
      }
      const questions = event.listQuestions();
      const checked = validateJoinInput(input, questions); // BR3.1-BR3.3
      if (!checked.ok) {
        return { kind: 'invalid', fields: checked.errors };
      }
      const { name, email, emailKey, answers } = checked.value;
      if (store.get('SELECT 1 AS taken FROM guest WHERE email_key = ? AND event_id = ?', emailKey, current.eventId)) {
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
        asOrganizer ? 1 : 0,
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

    countGuests,

    // U3 BR2.1-BR2.3, BR2.5: one field of the guest's own entry, in the
    // caller's transaction. `field` is name, email or answer-{questionId}.
    // Answers { kind: 'ok', value: <stored> } or a refusal.
    updateField(guestId, field, value) {
      return entryRefusal(guestId) ?? writeField(guestId, field, value);
    },

    // U3 BR2.4, Q2: "Save changes" without scripts. Each passing field is
    // saved; each refused one is returned with its message. A field that is
    // no longer known (a question deleted meanwhile) is skipped.
    saveEntry(guestId, fields) {
      const refusal = entryRefusal(guestId);
      if (refusal) {
        return refusal;
      }
      const refusals = [];
      for (const [field, value] of Object.entries(fields)) {
        const outcome = writeField(guestId, field, value);
        if (outcome.kind === 'invalid') {
          refusals.push({ field, kind: 'invalid', message: outcome.fields[0].message });
        } else if (outcome.kind === 'not-allowed') {
          refusals.push({ field, kind: 'not-allowed', reason: outcome.reason, message: outcome.message });
        }
      }
      return { kind: 'ok', refusals };
    },

    // Organizer page and draw only; never answers.
    listGuests() {
      return store
        .all('SELECT guest_id, name, email, is_organizer FROM guest WHERE (?1 IS NULL OR event_id = ?1) ORDER BY joined_at, rowid', scope.eventId)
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
      if (!getGuest(guestId)) {
        return { kind: 'not-found' };
      }
      store.run('DELETE FROM answer WHERE guest_id = ?', guestId);
      store.run('DELETE FROM guest WHERE guest_id = ?', guestId);
      access.revokePersonalSecret(guestId); // BR2.6
      return { kind: 'ok' };
    },

    // U2 BR3.1, NFR1.1, NFR6.3: names and join times only, in one query; the
    // page orders them (logic/names.js).
    listNames() {
      return store
        .all('SELECT name, joined_at FROM guest WHERE (?1 IS NULL OR event_id = ?1) ORDER BY joined_at, rowid', scope.eventId)
        .map((row) => ({ name: row.name, joinedAt: row.joined_at }));
    },

    // U2 BR2.3: the deleted question's answers, in the caller's transaction,
    // before event.deleteQuestion; refused once drawn (BR6.1).
    removeAnswersFor(questionId) {
      if (event.isDrawn()) {
        return { kind: 'not-allowed', reason: 'drawn', message: LOCKED_MESSAGE };
      }
      store.run('DELETE FROM answer WHERE question_id = ?2 AND guest_id IN (SELECT guest_id FROM guest WHERE (?1 IS NULL OR event_id = ?1))', scope.eventId, questionId);
      return { kind: 'ok' };
    },

    // U2 BR2.3: which questions have at least one non-empty answer, for the
    // C-04 delete text. Ids only; no answer text leaves the block (NFR1.1).
    answeredQuestionIds() {
      return store
        .all("SELECT DISTINCT question_id FROM answer WHERE TRIM(text) <> '' AND guest_id IN (SELECT guest_id FROM guest WHERE (?1 IS NULL OR event_id = ?1))", scope.eventId)
        .map((row) => row.question_id);
    },

    // U2 BR2.4 (moved from U3): required questions with no or an empty
    // answer, in question order.
    unansweredRequired(guestId) {
      const answers = store
        .all('SELECT question_id, text FROM answer WHERE guest_id = ?', guestId)
        .map((row) => ({ questionId: row.question_id, text: row.text }));
      return unansweredRequiredFrom(event.listQuestions(), answers);
    },

    // U4 BR2.2, NFR1.2, NFR6.2: how many guests have a required question
    // with no or an empty answer. One query for every answer, the guest ids
    // and questions as listed elsewhere, then the pure count; only the
    // integer leaves the block.
    countMissingRequired() {
      const answers = store
        .all('SELECT guest_id, question_id, text FROM answer WHERE guest_id IN (SELECT guest_id FROM guest WHERE (?1 IS NULL OR event_id = ?1))', scope.eventId)
        .map((row) => ({ guestId: row.guest_id, questionId: row.question_id, text: row.text }));
      const guestIds = store.all('SELECT guest_id FROM guest WHERE (?1 IS NULL OR event_id = ?1)', scope.eventId).map((row) => row.guest_id);
      return countMissingRequiredFrom(guestIds, event.listQuestions(), answers);
    },

    // U2 BR5.1: answers, then guests (foreign-key order).
    clearAll() {
      store.run('DELETE FROM answer WHERE guest_id IN (SELECT guest_id FROM guest WHERE (?1 IS NULL OR event_id = ?1))', scope.eventId);
      store.run('DELETE FROM guest WHERE (?1 IS NULL OR event_id = ?1)', scope.eventId);
      return { kind: 'ok' };
    }
  };
}
