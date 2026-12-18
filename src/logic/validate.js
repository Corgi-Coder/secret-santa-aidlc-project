// Field validation: trims, counts characters as code points and returns the
// exact mockup messages (NFR9.1). Building blocks call it; pages never decide
// validity.

const EVENT_NAME_MAX = 60; // BR1.1
const GIFT_EXPECTATIONS_MAX = 2000; // BR1.2
const GUEST_NAME_MAX = 60; // BR3.1
const EMAIL_MAX = 254; // BR3.2
const ANSWER_MAX = 1000; // BR3.3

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
  answerLong: 'Error: Answers can be up to 1,000 characters.'
};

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

// `questions` are the stored questions in position order; answers to
// unknown question ids are ignored (NFR9.2).
export function validateJoinInput({ name, email, answers }, questions) {
  const errors = [];
  const value = {
    name: trimmed(name),
    email: trimmed(email),
    emailKey: emailKey(email), // BR3.2, BR3.5
    answers: {}
  };
  if (value.name === '') {
    errors.push({ field: 'name', message: MESSAGES.guestNameEmpty }); // BR3.1
  } else if (countChars(value.name) > GUEST_NAME_MAX) {
    errors.push({ field: 'name', message: MESSAGES.guestNameLong }); // BR3.1
  }
  if (value.email === '') {
    errors.push({ field: 'email', message: MESSAGES.emailInvalid }); // BR3.2
  } else if (countChars(value.email) > EMAIL_MAX) {
    errors.push({ field: 'email', message: MESSAGES.emailLong }); // BR3.2
  } else if (!EMAIL_FORM.test(value.email)) {
    errors.push({ field: 'email', message: MESSAGES.emailInvalid }); // BR3.2
  }
  for (const question of questions) {
    const text = trimmed(answers?.[question.questionId]);
    value.answers[question.questionId] = text;
    const field = `answer-${question.questionId}`;
    if (question.required && text === '') {
      errors.push({ field, message: MESSAGES.answerMissing }); // BR3.3
    } else if (countChars(text) > ANSWER_MAX) {
      errors.push({ field, message: MESSAGES.answerLong }); // BR3.3
    }
  }
  return outcome(errors, value);
}
