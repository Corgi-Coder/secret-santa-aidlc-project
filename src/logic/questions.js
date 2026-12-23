// Questions and the take-part status (BR2.1, BR2.4, BR4.3). Pure (NFR12.2).

export const MAX_QUESTIONS = 20; // BR2.1, NFR9.1

// BR2.1: one more than the highest position in use, so deleting another
// question never reuses a position.
export function nextPosition(questions) {
  return questions.reduce((highest, question) => Math.max(highest, question.position), 0) + 1;
}

// BR2.4, AC1.5.4: required questions whose answer is missing or empty, in
// position order. `answers` is [{ questionId, text }].
export function unansweredRequiredFrom(questions, answers) {
  const answered = new Map(answers.map((answer) => [answer.questionId, answer.text]));
  return [...questions]
    .sort((a, b) => a.position - b.position)
    .filter((question) => question.required && (answered.get(question.questionId) ?? '').trim() === '')
    .map((question) => question.questionId);
}

// U4 BR2.2, NFR1.2: how many of `guestIds` have at least one required
// question with no or an empty answer, by unansweredRequiredFrom, so
// "missing" means the same everywhere. `answers` is [{ guestId, questionId,
// text }] for every guest. Answers one integer.
export function countMissingRequiredFrom(guestIds, questions, answers) {
  const byGuest = new Map(guestIds.map((guestId) => [guestId, []]));
  for (const answer of answers) {
    byGuest.get(answer.guestId)?.push(answer);
  }
  let count = 0;
  for (const guestAnswers of byGuest.values()) {
    if (unansweredRequiredFrom(questions, guestAnswers).length > 0) {
      count += 1;
    }
  }
  return count;
}

// BR4.3: the organizer page's status line. Before the draw it follows the
// choice; after it, only whether an organizer Guest exists. `joinLink` asks
// for the "Join from the event page" link. null means nothing more.
export function takePartStatus(takingPart, joined, drawn) {
  if (drawn) {
    return { text: joined ? 'You joined and are in the draw.' : "You're not in the draw.", joinLink: false };
  }
  if (!takingPart) {
    return null;
  }
  return joined ? { text: 'You have joined.', joinLink: false } : { text: "You haven't joined yet.", joinLink: true };
}
