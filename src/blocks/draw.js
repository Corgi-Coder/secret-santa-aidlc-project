// Draw block: run the draw once and read one giver's match (contract C2
// draw, BR4.x). Owns the match table. The matching function is passed in;
// the server passes logic/matches.js computeMatches.
import { DRAW_STARTED_MESSAGE } from './event.js';
import { MIN_PARTICIPANTS, TOO_FEW_MESSAGE } from '../logic/draw-rules.js'; // U4 BR1.1: at least 3

export const NO_ANSWER = '(No answer)'; // BR4.4

// Owner request 2026-12-24: clearAll is limited to `scope.eventId`.
export function createDrawBlock({ store, random, now, event, guests, computeMatches, scope = { eventId: null } }) {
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
      if (ids.length < MIN_PARTICIPANTS) { // U4 BR1.1: nothing is written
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

    // U2 BR5.1: first step of deleting the event.
    clearAll() {
      store.run('DELETE FROM "match" WHERE giver_guest_id IN (SELECT guest_id FROM guest WHERE (?1 IS NULL OR event_id = ?1))', scope.eventId);
      return { kind: 'ok' };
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
