// The whimsical touches' pure logic (owner request 2026-12-23): Santa code
// names, the Christmas countdown, the mascot's "someone joined" check and
// the optional jingle. Time and the audio context are passed in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { codeName, CODE_NAME_ADJECTIVES, CODE_NAME_NOUNS, christmasCountdown } from '../../src/logic/whimsy.js';
import { joinedMore, playJingle, JINGLE_NOTES } from '../../public/site.js';

test('a code name is "Agent", an adjective and a noun from the fixed lists', () => {
  const name = codeName('guest-1');
  const match = name.match(/^Agent (\w+) (\w+)$/);
  assert.ok(match, name);
  assert.ok(CODE_NAME_ADJECTIVES.includes(match[1]));
  assert.ok(CODE_NAME_NOUNS.includes(match[2]));
});

test('the same seed always gives the same code name; different seeds spread out', () => {
  assert.equal(codeName('abc'), codeName('abc'));
  const names = new Set(Array.from({ length: 40 }, (_, index) => codeName(`guest-${index}`)));
  assert.ok(names.size >= 30, `only ${names.size} different names for 40 seeds`);
});

test('a code name is built only from the fixed lists, whatever the seed holds', () => {
  for (const seed of ['', '<script>', '"quoted"', 'é ☃ 🎁', 'x'.repeat(500)]) {
    assert.match(codeName(seed), /^Agent [A-Z][a-z]+ [A-Z][a-z]+$/);
  }
});

test('the countdown counts sleeps in December up to Christmas Eve', () => {
  assert.equal(christmasCountdown(new Date(2026, 11, 1)), '24 sleeps until Christmas!');
  assert.equal(christmasCountdown(new Date(2026, 11, 23, 23, 59)), '2 sleeps until Christmas!');
  assert.equal(christmasCountdown(new Date(2026, 11, 24, 0, 1)), "1 sleep until Christmas — it's Christmas Eve!");
});

test('the countdown says Merry Christmas on the 25th and nothing on other days', () => {
  assert.equal(christmasCountdown(new Date(2026, 11, 25, 8)), 'Merry Christmas!');
  for (const day of [new Date(2026, 11, 26), new Date(2026, 10, 30), new Date(2027, 0, 5), new Date(2026, 6, 4)]) {
    assert.equal(christmasCountdown(day), null, day.toDateString());
  }
  assert.equal(christmasCountdown(null), null);
  assert.equal(christmasCountdown(new Date(Number.NaN)), null);
});

test('joinedMore is true only when the joined count went up', () => {
  assert.equal(joinedMore('2', '3'), true);
  assert.equal(joinedMore('0', '1'), true);
  assert.equal(joinedMore('3', '3'), false);
  assert.equal(joinedMore('3', '2'), false, 'a withdrawal does not wave');
  assert.equal(joinedMore(null, '3'), false);
  assert.equal(joinedMore('2', 'lots'), false);
});

test('the jingle is the Jingle Bells chorus: 11 notes, E E E, E E E, E G C D E', () => {
  assert.equal(JINGLE_NOTES.length, 11);
  const E = 659.25, G = 783.99, C = 523.25, D = 587.33;
  assert.deepEqual(JINGLE_NOTES.map(([frequency]) => frequency), [E, E, E, E, E, E, E, G, C, D, E]);
  for (const [, beats] of JINGLE_NOTES) {
    assert.ok(beats > 0);
  }
});

// A recording stand-in for the Web Audio API.
function fakeAudio() {
  const log = { oscillators: [], closed: false };
  class FakeContext {
    constructor() {
      this.currentTime = 10;
      this.destination = { name: 'speakers' };
      log.context = this;
    }

    createOscillator() {
      const osc = { frequency: { setValueAtTime: (value, at) => { osc.freq = value; osc.at = at; } }, connect: (node) => { osc.out = node; return node; }, start: (at) => { osc.startAt = at; }, stop: (at) => { osc.stopAt = at; } };
      log.oscillators.push(osc);
      return osc;
    }

    createGain() {
      const ramp = () => {};
      return { gain: { setValueAtTime: ramp, exponentialRampToValueAtTime: ramp }, connect: (node) => node };
    }
  }
  return { FakeContext, log };
}

test('playJingle schedules one tone per note, back to back, and answers the length in seconds', () => {
  const { FakeContext, log } = fakeAudio();
  const seconds = playJingle(FakeContext);
  assert.equal(log.oscillators.length, JINGLE_NOTES.length);
  assert.deepEqual(log.oscillators.map((osc) => osc.freq), JINGLE_NOTES.map(([frequency]) => frequency));
  for (let index = 1; index < log.oscillators.length; index += 1) {
    assert.ok(Math.abs(log.oscillators[index].startAt - log.oscillators[index - 1].stopAt) < 1e-9, 'each note starts as the last stops');
  }
  assert.ok(log.oscillators[0].startAt >= 10);
  assert.ok(seconds > 2 && seconds < 6, `${seconds} s`);
});

test('playJingle does nothing when the browser has no audio or refuses it', () => {
  assert.equal(playJingle(undefined), 0);
  class Refusing {
    constructor() {
      throw new Error('not allowed');
    }
  }
  assert.equal(playJingle(Refusing), 0);
});
