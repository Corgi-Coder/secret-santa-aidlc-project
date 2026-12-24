// Event block: the scope's event, its status and its questions (contract C2
// event, BR1.x; U2 BR1.2, BR2.1-BR2.3, BR4.1, BR5.1, BR6.1). Owns the event
// and question tables. Functions that change data run inside the caller's
// transaction (ADR-005) and check the drawn status first (BR6.1).
// Owner request 2026-12-24: several events at once. Every query is limited
// to `scope.eventId` (src/scope.js); null reaches every row, which with one
// event is that event. Creation is capped at `maxEvents`.
import { makeUniqueToken } from './access.js';
import { validateEventInput, validateGiftExpectations, validateQuestionText, validateNewQuestions, validateEventDate } from '../logic/validate.js';
import { DEFAULT_MAX_EVENTS } from '../settings.js';
import { MAX_QUESTIONS, nextPosition } from '../logic/questions.js';

// Owner request 2026-12-24: the event cap and the hourly creation limit.
export const EVENTS_FULL_MESSAGE = "This site is hosting as many events as it can right now. Please try again in a few days.";
export const CREATE_LIMIT = 10;
export const CREATE_LIMIT_MESSAGE = 'Lots of events were created in the last hour. Please try again a little later.';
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
    createdAt: row.created_at,
    eventDate: row.event_date ?? null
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

const today = (now) => now().slice(0, 10);

// "Not saved: " plus the message without its "Error: " (as U3 BR2.2).
const notSaved = (message) => `Not saved: ${message.replace(/^Error: /, '')}`;

export function createEventBlock({ store, random, now, scope = { eventId: null }, maxEvents = DEFAULT_MAX_EVENTS }) {
  const getEvent = () => {
    const row = store.get('SELECT * FROM event WHERE (?1 IS NULL OR event_id = ?1) ORDER BY rowid LIMIT 1', scope.eventId);
    return row ? toEvent(row) : null;
  };
  const eventById = (eventId) => {
    const row = store.get('SELECT * FROM event WHERE event_id = ?', eventId);
    return row ? toEvent(row) : null;
  };
  const countEvents = () => store.get('SELECT COUNT(*) AS n FROM event').n;
  const getQuestion = (questionId) => {
    const row = store.get(
      'SELECT question_id, text, required, position FROM question WHERE question_id = ?1 AND (?2 IS NULL OR event_id = ?2)',
      questionId,
      scope.eventId
    );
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
    store
      .all('SELECT question_id, text, required, position FROM question WHERE (?1 IS NULL OR event_id = ?1) ORDER BY position', scope.eventId)
      .map(toQuestion);

  return {
    getEvent,
    countEvents,
    maxEvents,

    // Owner request 2026-12-24: every event with when its draw ran, for the
    // hosting-computer page and the cleanup; never scoped.
    listEvents() {
      return store
        .all(`SELECT e.*, (SELECT MIN(m.drawn_at) FROM "match" m JOIN guest g ON g.guest_id = m.giver_guest_id WHERE g.event_id = e.event_id) AS drawn_at
FROM event e ORDER BY e.created_at, e.rowid`)
        .map((row) => ({ ...toEvent(row), drawnAt: row.drawn_at ?? null }));
    },

    // Call inside the request's transaction, so the cap check and the
    // insert see the same state (owner request 2026-12-24: the cap replaces
    // BR1.3's one event).
    createEvent(input, { ignoreCap = false } = {}) {
      const checked = validateEventInput(input); // BR1.1, BR1.2
      const date = validateEventDate(input.eventDate, today(now)); // owner request 2026-12-24
      const questions = validateNewQuestions(input.questions); // host feedback 2026-12-24
      if (!checked.ok || !date.ok || !questions.ok) {
        const dateErrors = date.ok ? [] : [{ field: 'eventDate', message: date.message }];
        return { kind: 'invalid', fields: [...(checked.errors ?? []), ...dateErrors, ...(questions.errors ?? [])] };
      }
      if (!ignoreCap && countEvents() >= maxEvents) {
        return { kind: 'not-allowed', reason: 'full', message: EVENTS_FULL_MESSAGE };
      }
      const { name, giftExpectations, organizerTakesPart } = checked.value;
      const eventIdTaken = (id) => eventById(id) !== null;
      const eventId = makeUniqueToken(random, eventIdTaken); // BR2.1
      store.run(
        'INSERT INTO event (event_id, name, gift_expectations, organizer_takes_part, status, created_at, event_date) VALUES (?, ?, ?, ?, ?, ?, ?)',
        eventId,
        name,
        giftExpectations,
        organizerTakesPart ? 1 : 0,
        'open',
        now(),
        date.value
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
      return { kind: 'ok', event: eventById(eventId) };
    },

    // Owner request 2026-12-24: the party date may change, or be cleared,
    // before and after the draw: it is not part of the draw. An empty value
    // clears it; refusals use the autosave wording.
    setEventDate(value) {
      const current = getEvent();
      if (!current) {
        return { kind: 'not-found' };
      }
      const checked = validateEventDate(value, today(now));
      if (!checked.ok) {
        return { kind: 'invalid', fields: [{ field: 'eventDate', message: notSaved(checked.message) }] };
      }
      store.run('UPDATE event SET event_date = ? WHERE event_id = ?', checked.value, current.eventId);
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
      store.run('UPDATE question SET text = ?1, required = ?2 WHERE question_id = ?3 AND (?4 IS NULL OR event_id = ?4)', wording, isRequired ? 1 : 0, questionId, scope.eventId);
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
      store.run('DELETE FROM question WHERE question_id = ?1 AND (?2 IS NULL OR event_id = ?2)', questionId, scope.eventId);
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
      store.run('DELETE FROM question WHERE (?1 IS NULL OR event_id = ?1)', scope.eventId);
      store.run('DELETE FROM event WHERE (?1 IS NULL OR event_id = ?1)', scope.eventId);
      return { kind: 'ok' };
    }
  };
}
