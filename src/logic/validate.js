// Field validation: trims, counts characters as code points and returns the
// exact mockup messages (NFR9.1). Building blocks call it; pages never decide
// validity.

const EVENT_NAME_MAX = 60; // BR1.1
const GIFT_EXPECTATIONS_MAX = 2000; // BR1.2
const GUEST_NAME_MAX = 60; // BR3.1
const EMAIL_MAX = 254; // BR3.2
const ANSWER_MAX = 1000; // BR3.3
const QUESTION_MAX = 200; // U2 BR2.1

// BR3.2: local-part@domain with a dot in the domain, no spaces, one "@".
const EMAIL_FORM = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const MESSAGES = {
  eventNameEmpty: 'Error: Enter an event name.',
  eventNameLong: 'Error: Event names can be up to 60 characters.',
  giftExpectationsLong: 'Error: Gift expectations can be up to 2,000 characters.',
  takingPartMissing: 'Error: Choose whether you take part.',
  guestNameEmpty: 'Error: Enter your name.',
  guestNameLong: 'Error: Names can be up to 60 characters.',
  emailInvalid: 'Error: Enter an email like name@example.com.',
  emailLong: 'Error: Emails can be up to 254 characters.',
  answerMissing: 'Error: Answer this question.',
  answerLong: 'Error: Answers can be up to 1,000 characters.',
  // U2 autosave refusals (BR1.2, BR2.1, BR2.2): the stored value is kept.
  giftExpectationsNotSaved: 'Not saved: gift expectations can be up to 2,000 characters.',
  questionEmpty: 'Not saved: a question needs some wording.',
  questionLong: 'Not saved: questions can be up to 200 characters.',
  // Host feedback 2026-12-24: questions typed on the create-event form.
  newQuestionLong: 'Error: Questions can be up to 200 characters.',
  // Owner request 2026-12-24: the optional party date.
  eventDateInvalid: 'Error: Enter the party date as a real date, or leave it blank.',
  eventDatePast: "Error: The party date can't be in the past.",
  eventDateFar: 'Error: The party date must be within the next two years.'
};

const DATE_FORM = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_MS = 24 * 60 * 60 * 1000;

// Owner request 2026-12-24: a blank date is none; otherwise a real
// YYYY-MM-DD day from yesterday (time zones differ) to two years after
// `today` (YYYY-MM-DD, the server's day).
export function validateEventDate(raw, today) {
  const text = trimmed(raw);
  if (text === '') {
    return { ok: true, value: null };
  }
  const parts = DATE_FORM.exec(text);
  const day = parts ? Date.UTC(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3])) : NaN;
  if (Number.isNaN(day) || new Date(day).toISOString().slice(0, 10) !== text) {
    return { ok: false, message: MESSAGES.eventDateInvalid };
  }
  const todayMs = Date.parse(`${today}T00:00:00.000Z`);
  if (day < todayMs - DAY_MS) {
    return { ok: false, message: MESSAGES.eventDatePast };
  }
  const limit = new Date(todayMs);
  limit.setUTCFullYear(limit.getUTCFullYear() + 2);
  if (day > limit.getTime()) {
    return { ok: false, message: MESSAGES.eventDateFar };
  }
  return { ok: true, value: text };
}

// Anything that is not a string is treated as empty text (NFR3).
function trimmed(value) {
  return typeof value === 'string' ? value.trim() : '';
}

// NFR9: characters as a person sees them (code points).
export function countChars(text) {
  return [...text].length;
}

// BR3.2, FR3.3: the comparison key is the trimmed, lower-cased email.
export function emailKey(email) {
  return trimmed(email).toLowerCase();
}

function outcome(errors, value) {
  return errors.length === 0 ? { ok: true, value } : { ok: false, errors };
}

export function validateEventInput({ name, giftExpectations, takingPart }) {
  const errors = [];
  const value = {
    name: trimmed(name),
    giftExpectations: trimmed(giftExpectations),
    organizerTakesPart: takingPart === 'yes'
  };
  if (value.name === '') {
    errors.push({ field: 'name', message: MESSAGES.eventNameEmpty }); // BR1.1
  } else if (countChars(value.name) > EVENT_NAME_MAX) {
    errors.push({ field: 'name', message: MESSAGES.eventNameLong }); // BR1.1
  }
  if (countChars(value.giftExpectations) > GIFT_EXPECTATIONS_MAX) {
    errors.push({ field: 'giftExpectations', message: MESSAGES.giftExpectationsLong }); // BR1.2
  }
  if (takingPart !== 'yes' && takingPart !== 'no') {
    errors.push({ field: 'takingPart', message: MESSAGES.takingPartMissing }); // BR1.3
  }
  return outcome(errors, value);
}

// Host feedback 2026-12-24: the create-event form's question rows, in row
// order. Blank rows are skipped; "optional" makes a question optional and
// anything else keeps it required, as on the organizer page. A refusal names
// its row as the field `question-<row number>`.
export function validateNewQuestions(rows = []) {
  const errors = [];
  const value = [];
  (rows ?? []).forEach((row, index) => {
    const text = trimmed(row?.text);
    if (text === '') {
      return;
    }
    if (countChars(text) > QUESTION_MAX) {
      errors.push({ field: `question-${index + 1}`, message: MESSAGES.newQuestionLong });
      return;
    }
    value.push({ text, required: row.required !== 'optional' });
  });
  return outcome(errors, value);
}

// U2 BR1.2: the autosaved expectations, trimmed, up to 2,000; empty allowed.
export function validateGiftExpectations(value) {
  const text = trimmed(value);
  if (countChars(text) > GIFT_EXPECTATIONS_MAX) {
    return outcome([{ field: 'value', message: MESSAGES.giftExpectationsNotSaved }]);
  }
  return outcome([], text);
}

// U2 BR2.1, BR2.2: question wording, 1-200 after trimming.
export function validateQuestionText(value) {
  const text = trimmed(value);
  if (text === '') {
    return outcome([{ field: 'text', message: MESSAGES.questionEmpty }]);
  }
  if (countChars(text) > QUESTION_MAX) {
    return outcome([{ field: 'text', message: MESSAGES.questionLong }]);
  }
  return outcome([], text);
}

// U3 BR2.2: a value that is not a string gets the message for an empty field.
const EMPTY_FIELD_MESSAGES = {
  name: MESSAGES.guestNameEmpty,
  email: MESSAGES.emailInvalid,
  answer: MESSAGES.answerMissing
};

// The rule each field's trimmed text breaks, or null (BR3.1-BR3.3).
const FIELD_RULES = {
  name: (text) => {
    if (text === '') {
      return MESSAGES.guestNameEmpty; // BR3.1
    }
    return countChars(text) > GUEST_NAME_MAX ? MESSAGES.guestNameLong : null; // BR3.1
  },
  email: (text) => {
    if (text === '') {
      return MESSAGES.emailInvalid; // BR3.2
    }
    if (countChars(text) > EMAIL_MAX) {
      return MESSAGES.emailLong; // BR3.2
    }
    return EMAIL_FORM.test(text) ? null : MESSAGES.emailInvalid; // BR3.2
  },
  answer: (text, question) => {
    if (question.required && text === '') {
      return MESSAGES.answerMissing; // BR3.3
    }
    return countChars(text) > ANSWER_MAX ? MESSAGES.answerLong : null; // BR3.3
  }
};

// U3 BR2.2, NFR9.1: one guest field ('name', 'email' or 'answer' with its
// question), checked by the join rules. Answers { ok: true, value } with the
// trimmed text, or { ok: false, message } with the S3 message.
export function validateField(field, value, question) {
  if (typeof value !== 'string') {
    return { ok: false, message: EMPTY_FIELD_MESSAGES[field] };
  }
  const text = value.trim();
  const message = FIELD_RULES[field](text, question);
  return message ? { ok: false, message } : { ok: true, value: text };
}

// `questions` are the stored questions in position order; answers to
// unknown question ids are ignored (NFR9.2). A missing value is empty text.
export function validateJoinInput({ name, email, answers }, questions) {
  const errors = [];
  const value = {
    name: trimmed(name),
    email: trimmed(email),
    emailKey: emailKey(email), // BR3.2, BR3.5
    answers: {}
  };
  const check = (field, kind, text, question) => {
    const checked = validateField(kind, text, question);
    if (!checked.ok) {
      errors.push({ field, message: checked.message });
    }
  };
  check('name', 'name', value.name);
  check('email', 'email', value.email);
  for (const question of questions) {
    const text = trimmed(answers?.[question.questionId]);
    value.answers[question.questionId] = text;
    check(`answer-${question.questionId}`, 'answer', text, question);
  }
  return outcome(errors, value);
}
