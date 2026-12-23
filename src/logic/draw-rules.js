// Draw rules (U4 BR1.1, BR2.1, BR2.2, C-07). Pure (NFR12.2).

// BR1.1, FR5.1: the organizer included when they joined. Replaces U1's
// interim minimum of 2.
export const MIN_PARTICIPANTS = 3;

// BR1.1: the bar text and the refusal message are one constant, with no
// full stop, as in the mockup (C-07).
export const TOO_FEW_MESSAGE = 'At least 3 people must join first';

// C-07, BR1.1, BR3.3: the draw bar's state from the joined count and the
// event status.
export function drawBarState({ count, drawn }) {
  if (drawn) {
    return 'locked';
  }
  return count < MIN_PARTICIPANTS ? 'too-few' : 'ready';
}

// C-07: the ready bar. Only shown with 3 or more, so never singular.
export const readyText = (count) => `${count} people are in.`;

// BR2.1, AC4.2.1: the C-04 "Start the draw?" body, from the mockup.
export const drawConfirmText = (count) =>
  `${count} people will each get someone to buy for. After this, nobody can join, edit or withdraw, the expectations and questions are locked, and the draw can't be redone.`;

// BR2.2 (new wording, Q1): the warning from the count only, never names;
// empty when nobody is missing an answer.
export function missingAnswersText(missingCount) {
  if (missingCount === 0) {
    return '';
  }
  if (missingCount === 1) {
    return "1 person hasn't answered every required question. Their giver will see (No answer).";
  }
  return `${missingCount} people haven't answered every required question. Their givers will see (No answer).`;
}
