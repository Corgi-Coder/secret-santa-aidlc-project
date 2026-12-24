// Wires the four building blocks over a fresh store for block-level tests.
import { mkdtemp, rm } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openStore } from '../../../src/store.js';
import { createAccessBlock } from '../../../src/blocks/access.js';
import { createEventBlock } from '../../../src/blocks/event.js';
import { createGuestsBlock } from '../../../src/blocks/guests.js';
import { createDrawBlock } from '../../../src/blocks/draw.js';

// A random source with real random bytes, for tests that need unique ids.
export const realRandom = {
  bytes: (count) => randomBytes(count),
  float: () => randomBytes(4).readUInt32BE() / 2 ** 32
};

// Pairs each id with the next one: a valid derangement for 2+ ids.
export function rotate(ids) {
  return ids.map((id, index) => ({ giver: id, recipient: ids[(index + 1) % ids.length] }));
}

export async function makeBlocks(options = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'santa-blocks-'));
  const store = openStore(join(dir, 'santa.db'));
  const random = options.random ?? realRandom;
  const now = options.now ?? (() => '2026-12-18T10:00:00.000Z');
  const access = createAccessBlock({ store, random, now });
  const event = createEventBlock({ store, random, now });
  const guests = createGuestsBlock({ store, random, now, event, access });
  const draw = createDrawBlock({
    store,
    random,
    now,
    event,
    guests,
    computeMatches: options.computeMatches ?? rotate
  });
  return {
    store,
    access,
    event,
    guests,
    draw,
    async cleanup() {
      store.close();
      await rm(dir, { recursive: true, force: true });
    }
  };
}
