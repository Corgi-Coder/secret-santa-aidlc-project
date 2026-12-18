// Random source adapter (TS4, NFR2.1, NFR12.2). The app passes this secure
// source in; tests pass a fixed one. Shape: { bytes(count), float() }.
import { randomBytes } from 'node:crypto';

const FLOAT_BITS = 2 ** 53;

export function createSecureRandom() {
  return {
    bytes(count) {
      return randomBytes(count);
    },
    // A float in [0, 1) from 53 secure random bits.
    float() {
      const buffer = randomBytes(8);
      const high = buffer.readUInt32BE(0) >>> 5; // 27 bits
      const low = buffer.readUInt32BE(4) >>> 6; // 26 bits
      return (high * 2 ** 26 + low) / FLOAT_BITS;
    }
  };
}

// An integer in 0..count-1 from a float source; clamped so a faulty source
// that returns 1 still stays in range.
export function randomInt(randomFloat, count) {
  return Math.min(Math.floor(randomFloat() * count), count - 1);
}
