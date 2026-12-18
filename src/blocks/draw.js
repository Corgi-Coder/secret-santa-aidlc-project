// Draw block: run the draw once and read one giver's match (contract C2
// draw, BR4.x). Owns the match table. The matching function is passed in;
// the server passes logic/matches.js computeMatches.
import { DRAW_STARTED_MESSAGE } from './event.js';

export const MIN_PARTICIPANTS = 2; // BR4.3 (U4 raises this to 3)
export const TOO_FEW_MESSAGE = 'At least 2 people must join first.';
export const NO_ANSWER = '(No answer)'; // BR4.4

export function createDrawBlock({ store, random, now, event, guests, computeMatches }) {
  return {
    // BR4.3: reads the participants, stores the matches and locks the event
    // inside the caller's transaction, so all of it happens or none does.
    runDraw() {
      const current = event.getEvent();
      if (!current) {
        return { kind: 'not-found' };
      }
      if (current.status === 'drawn') {
        return { kind: 'not-allowed', reason: 'already-drawn', message: DRAW_STARTED_MESSAGE };
      }
      const ids = guests.listGuests().map((guest) => guest.guestId);
      if (ids.length < MIN_PARTICIPANTS) {
        return { kind: 'not-allowed', reason: 'too-few', message: TOO_FEW_MESSAGE };
      }
      const pairs = computeMatches(ids, () => random.float());
      const drawnAt = now();
      for (const { giver, recipient } of pairs) {
        store.run(
          'INSERT INTO "match" (giver_guest_id, recipient_guest_id, drawn_at) VALUES (?, ?, ?)',
          giver,
          recipient,
          drawnAt
        );
      }
      return event.lock(); // BR1.4
    },

    // BR4.4, NFR1.1: looks up one row by the giver's own id; nothing here
    // lists other matches.
    matchFor(giverGuestId) {
      const row = store.get(
        'SELECT recipient_guest_id FROM "match" WHERE giver_guest_id = ?',
        giverGuestId
      );
      if (!row) {
        return null;
      }
      const recipient = guests.getGuest(row.recipient_guest_id);
      const answerText = new Map(
        guests.getAnswers(recipient.guestId).map((answer) => [answer.questionId, answer.text])
      );
      return {
        recipientName: recipient.name,
        giftExpectations: event.getEvent().giftExpectations,
        answers: event.listQuestions().map((question) => {
          const text = answerText.get(question.questionId) ?? '';
          return { question: question.text, text: text.trim() === '' ? NO_ANSWER : text };
        })
      };
    }
  };
}
