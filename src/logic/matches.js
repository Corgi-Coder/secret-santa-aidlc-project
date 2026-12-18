// computeMatches: pure, its randomness passed in (BR4.1, BR4.2, NFR12.2).
import { randomInt } from '../random.js';

export const MAX_SHUFFLES = 1000; // BR4.2: stops a broken source from looping

// Fisher-Yates driven only by `random` (a function giving [0, 1)).
function shuffle(ids, random) {
  const order = [...ids];
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = randomInt(random, i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

// BR4.1: every id gives to exactly one other and receives from exactly one.
// BR4.2: reshuffling until no one has themselves makes every derangement
// equally likely, including pairs who buy for each other.
export function computeMatches(ids, random) {
  if (!Array.isArray(ids) || ids.length < 2) {
    throw new RangeError('computeMatches needs at least 2 participants');
  }
  for (let attempt = 0; attempt < MAX_SHUFFLES; attempt += 1) {
    const order = shuffle(ids, random);
    if (order.every((recipient, index) => recipient !== ids[index])) {
      return ids.map((giver, index) => ({ giver, recipient: order[index] }));
    }
  }
  throw new Error(`computeMatches found no valid draw in ${MAX_SHUFFLES} shuffles; the random source looks broken`);
}
