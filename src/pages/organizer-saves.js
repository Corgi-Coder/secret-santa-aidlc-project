// Background JSON saves from the organizer page (W3-W5; contract C1
// expectations, questions, take-part; BR6.3 error shapes). The server shell's
// organizer guard has already checked the secret, the cross-site header and
// the content type; each handler opens its own transaction (ADR-005) and
// re-checks the secret inside it, so a racing delete is safe. Only the
// expected keys are read, each type-checked (security-design.md).

const STATUS_FOR = { invalid: 400, 'not-found': 404, 'not-allowed': 409 };

export const jsonAnswer = (status, json) => ({ status, json });
export const NOT_FOUND_JSON = jsonAnswer(404, { error: 'not-found' });
export const INVALID_JSON = jsonAnswer(400, { error: 'invalid', fields: [] });

// A refusal from a building block in the contract's JSON error shape (U3
// field saves answer the same shapes).
export function refusal(outcome) {
  const status = STATUS_FOR[outcome.kind];
  if (outcome.kind === 'invalid') {
    return jsonAnswer(status, { error: 'invalid', fields: outcome.fields });
  }
  if (outcome.kind === 'not-allowed') {
    return jsonAnswer(status, { error: 'not-allowed', reason: outcome.reason, message: outcome.message });
  }
  return NOT_FOUND_JSON;
}

const isString = (value) => typeof value === 'string';
const isBoolean = (value) => typeof value === 'boolean';

export function createOrganizerSaves({ store, event, guests, access }) {
  const asOrganizer = (secret, change) =>
    store.inTransaction(() => (access.resolve(secret)?.kind === 'organizer' ? change() : { kind: 'not-found' }));

  return {
    // W3, BR1.2: answers the stored value.
    saveExpectations({ params, json }) {
      if (!isString(json.value)) {
        return INVALID_JSON;
      }
      const outcome = asOrganizer(params.secret, () => event.setGiftExpectations(json.value));
      return outcome.kind === 'ok' ? jsonAnswer(200, { value: outcome.event.giftExpectations }) : refusal(outcome);
    },

    // Owner request 2026-12-24: the party date; '' clears it. Answers the
    // stored value, '' for none.
    saveDate({ params, json }) {
      if (!isString(json.value)) {
        return INVALID_JSON;
      }
      const outcome = asOrganizer(params.secret, () => event.setEventDate(json.value));
      return outcome.kind === 'ok' ? jsonAnswer(200, { value: outcome.event.eventDate ?? '' }) : refusal(outcome);
    },

    // W4 Add, BR2.1, NFR9.2.
    addQuestion({ params, json }) {
      if (!isString(json.text) || !isBoolean(json.required)) {
        return INVALID_JSON;
      }
      const outcome = asOrganizer(params.secret, () => event.addQuestion(json.text, json.required));
      return outcome.kind === 'ok' ? jsonAnswer(201, outcome.question) : refusal(outcome);
    },

    // W4 Edit, BR2.2: wording, the required flag, or both.
    updateQuestion({ params, json }) {
      const hasText = json.text !== undefined;
      const hasRequired = json.required !== undefined;
      if ((!hasText && !hasRequired) || (hasText && !isString(json.text)) || (hasRequired && !isBoolean(json.required))) {
        return INVALID_JSON;
      }
      const change = { text: hasText ? json.text : undefined, required: hasRequired ? json.required : undefined };
      const outcome = asOrganizer(params.secret, () => event.updateQuestion(params.questionId, change));
      return outcome.kind === 'ok' ? jsonAnswer(200, outcome.question) : refusal(outcome);
    },

    // W4 Delete, BR2.3: its answers, then the question, together. The
    // answers step refuses first once drawn, so nothing is removed then.
    deleteQuestion({ params }) {
      const outcome = asOrganizer(params.secret, () => {
        const answersRemoved = guests.removeAnswersFor(params.questionId);
        return answersRemoved.kind === 'ok' ? event.deleteQuestion(params.questionId) : answersRemoved;
      });
      return outcome.kind === 'ok' ? { status: 204 } : refusal(outcome);
    },

    // W5, BR4.1, NFR1.2: No after joining removes the organizer's Guest as a
    // withdrawal, in the same transaction. Answers { takingPart, joined }.
    setTakingPart({ params, json }) {
      if (!isBoolean(json.takingPart)) {
        return INVALID_JSON;
      }
      const outcome = asOrganizer(params.secret, () => {
        const stored = event.setTakingPart(json.takingPart);
        if (stored.kind !== 'ok') {
          return stored;
        }
        const organizer = guests.organizerGuest();
        if (!json.takingPart && organizer) {
          guests.removeGuest(organizer.guestId);
        }
        return { kind: 'ok', takingPart: json.takingPart, joined: guests.organizerGuest() !== null };
      });
      return outcome.kind === 'ok' ? jsonAnswer(200, { takingPart: outcome.takingPart, joined: outcome.joined }) : refusal(outcome);
    }
  };
}
