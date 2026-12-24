// Event block: the one event, its status and its questions (contract C2
// event, BR1.x; U2 BR1.2, BR2.1-BR2.3, BR4.1, BR5.1, BR6.1). Owns the event
// and question tables. Functions that change data run inside the caller's
// transaction (ADR-005) and check the drawn status first (BR6.1).
import { makeToken, makeUniqueToken } from './access.js';
import { validateEventInput, validateGiftExpectations, validateQuestionText, validateNewQuestions } from '../logic/validate.js';
import { MAX_QUESTIONS, nextPosition } from '../logic/questions.js';

export const EVENT_EXISTS_MESSAGE = 'An event is already set up.'; // BR1.3
export const DRAW_STARTED_MESSAGE = 'The draw has started.'; // BR5.8
export const LOCKED_MESSAGE = 'The draw has started. Everything is locked.'; // U2 BR6.1
export const QUESTIONS_FULL_MESSAGE = "You've reached the limit of 20 questions."; // BR2.1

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

function toQuestion(row) {
  return {
    questionId: row.question_id,
    text: row.text,
    required: row.required === 1,
    position: row.position
  };
}

const lockedRefusal = () => ({ kind: 'not-allowed', reason: 'drawn', message: LOCKED_MESSAGE }); // BR6.1

export function createEventBlock({ store, random, now }) {
  const getEvent = () => {
    const row = store.get('SELECT * FROM event');
    return row ? toEvent(row) : null;
  };
  const getQuestion = (questionId) => {
    const row = store.get('SELECT question_id, text, required, position FROM question WHERE question_id = ?', questionId);
    return row ? toQuestion(row) : null;
  };
  const questionIdTaken = (id) => store.get('SELECT 1 AS taken FROM question WHERE question_id = ?', id) !== undefined;

  // BR6.1: every U2 change starts here; answers the refusal or the open event.
  const openEvent = () => {
    const current = getEvent();
    if (!current) {
      return { refusal: { kind: 'not-found' } };
    }
    return current.status === 'drawn' ? { refusal: lockedRefusal() } : { current };
  };
  const listQuestions = () =>
    store.all('SELECT question_id, text, required, position FROM question ORDER BY position').map(toQuestion);

  return {
    getEvent,

    // BR1.3: call inside the request's transaction, so the existence check
    // and the insert see the same state.
    createEvent(input) {
      const checked = validateEventInput(input); // BR1.1, BR1.2
      const questions = validateNewQuestions(input.questions); // host feedback 2026-12-24
      if (!checked.ok || !questions.ok) {
        return { kind: 'invalid', fields: [...(checked.errors ?? []), ...(questions.errors ?? [])] };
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
      // Host feedback 2026-12-24: the form's questions, in the same
      // transaction as the event, numbered from 1 in row order.
      questions.value.forEach((question, index) => {
        store.run(
          'INSERT INTO question (question_id, event_id, text, required, position) VALUES (?, ?, ?, ?, ?)',
          makeUniqueToken(random, questionIdTaken),
          eventId,
          question.text,
          question.required ? 1 : 0,
          index + 1
        );
      });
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

    listQuestions,

    // BR1.2: trimmed, up to 2,000 code points, empty allowed.
    setGiftExpectations(text) {
      const { refusal, current } = openEvent();
      if (refusal) {
        return refusal;
      }
      const checked = validateGiftExpectations(text);
      if (!checked.ok) {
        return { kind: 'invalid', fields: checked.errors };
      }
      store.run('UPDATE event SET gift_expectations = ? WHERE event_id = ?', checked.value, current.eventId);
      return { kind: 'ok', event: getEvent() };
    },

    // BR2.1, NFR9.2: the count check and the insert share the caller's
    // transaction, so two adds at 19 leave 20.
    addQuestion(text, required) {
      const { refusal, current } = openEvent();
      if (refusal) {
        return refusal;
      }
      const questions = listQuestions();
      if (questions.length >= MAX_QUESTIONS) {
        return { kind: 'not-allowed', reason: 'full', message: QUESTIONS_FULL_MESSAGE };
      }
      const checked = validateQuestionText(text);
      if (!checked.ok) {
        return { kind: 'invalid', fields: checked.errors };
      }
      const questionId = makeUniqueToken(random, questionIdTaken);
      store.run(
        'INSERT INTO question (question_id, event_id, text, required, position) VALUES (?, ?, ?, ?, ?)',
        questionId,
        current.eventId,
        checked.value,
        required === true ? 1 : 0,
        nextPosition(questions)
      );
      return { kind: 'ok', question: getQuestion(questionId) };
    },

    // BR2.2, BR2.4: the question keeps its id, so answers stay untouched.
    updateQuestion(questionId, { text, required } = {}) {
      const { refusal } = openEvent();
      if (refusal) {
        return refusal;
      }
      const question = getQuestion(questionId);
      if (!question) {
        return { kind: 'not-found' };
      }
      let wording = question.text;
      if (text !== undefined) {
        const checked = validateQuestionText(text);
        if (!checked.ok) {
          return { kind: 'invalid', fields: checked.errors };
        }
        wording = checked.value;
      }
      const isRequired = typeof required === 'boolean' ? required : question.required;
      store.run('UPDATE question SET text = ?, required = ? WHERE question_id = ?', wording, isRequired ? 1 : 0, questionId);
      return { kind: 'ok', question: getQuestion(questionId) };
    },

    // BR2.3: the caller removes the answers first (guests.removeAnswersFor),
    // in the same transaction; other positions stay.
    deleteQuestion(questionId) {
      const { refusal } = openEvent();
      if (refusal) {
        return refusal;
      }
      if (!getQuestion(questionId)) {
        return { kind: 'not-found' };
      }
      store.run('DELETE FROM question WHERE question_id = ?', questionId);
      return { kind: 'ok' };
    },

    // BR4.1: the caller removes the organizer's Guest when needed.
    setTakingPart(takingPart) {
      const { refusal, current } = openEvent();
      if (refusal) {
        return refusal;
      }
      store.run('UPDATE event SET organizer_takes_part = ? WHERE event_id = ?', takingPart === true ? 1 : 0, current.eventId);
      return { kind: 'ok', event: getEvent() };
    },

    // BR5.1: last step of the delete; allowed before and after the draw. The
    // caller clears draw, guests and access first, in the same transaction.
    deleteEvent() {
      if (!getEvent()) {
        return { kind: 'not-found' };
      }
      store.run('DELETE FROM question');
      store.run('DELETE FROM event');
      return { kind: 'ok' };
    }
  };
}
