// Entry logic for U3: the joined-count wording on S3, the known fields of an
// entry, and the field-name lookup (BR1.1, BR2.2, BR2.4, Q3). Pure
// (NFR12.2): no store, no request.

const ANSWER_PREFIX = 'answer-';

// BR1.1, Q3: "No one has joined yet.", "1 person has joined so far.",
// "n people have joined so far.".
export function joinedCountText(count) {
  if (count === 0) {
    return 'No one has joined yet.';
  }
  return count === 1 ? '1 person has joined so far.' : `${count} people have joined so far.`;
}

// NFR3.2: the field part of a save address is a lookup key only. Answers
// { kind: 'name' }, { kind: 'email' }, { kind: 'answer', questionId,
// question } for a current question found by exact id, or null.
export function parseFieldName(field, questions) {
  if (field === 'name' || field === 'email') {
    return { kind: field };
  }
  if (typeof field !== 'string' || !field.startsWith(ANSWER_PREFIX)) {
    return null;
  }
  const questionId = field.slice(ANSWER_PREFIX.length);
  const question = questions.find((item) => item.questionId === questionId);
  return question ? { kind: 'answer', questionId, question } : null;
}

// BR2.4, NFR3.2: from a "Save changes" form, only name, email and the
// answers to current questions, in question order; a field the form does
// not carry is left out, so it is not changed.
export function pickEntryFields(form, questions) {
  const names = ['name', 'email', ...questions.map((question) => `${ANSWER_PREFIX}${question.questionId}`)];
  const picked = {};
  for (const name of names) {
    if (form.has(name)) {
      picked[name] = form.get(name);
    }
  }
  return picked;
}
