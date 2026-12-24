// Owner request 2026-12-24: an optional party date, an event countdown beside
// the Christmas one, the event cap setting and the cleanup rules. Pure parts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateEventDate, MESSAGES } from '../../src/logic/validate.js';
import { eventCountdown } from '../../src/logic/whimsy.js';
import { expiredEventIds, EXPIRY } from '../../src/logic/expiry.js';
import { startupLines } from '../../src/logic/startup.js';
import { loadSettings, SettingsError } from '../../src/settings.js';

const TODAY = '2026-12-10';

test('a blank party date is allowed and stored as none', () => {
  assert.deepEqual(validateEventDate('', TODAY), { ok: true, value: null });
  assert.deepEqual(validateEventDate('   ', TODAY), { ok: true, value: null });
  assert.deepEqual(validateEventDate(undefined, TODAY), { ok: true, value: null });
});

test('a real date from yesterday up to two years ahead is accepted', () => {
  assert.deepEqual(validateEventDate('2026-12-20', TODAY), { ok: true, value: '2026-12-20' });
  assert.deepEqual(validateEventDate(' 2026-12-09 ', TODAY), { ok: true, value: '2026-12-09' }, 'yesterday, for time zones');
  assert.deepEqual(validateEventDate('2028-12-10', TODAY), { ok: true, value: '2028-12-10' });
});

test('a date that is not a real YYYY-MM-DD date is refused', () => {
  for (const raw of ['2026-02-30', '20/12/2026', '2026-1-5', 'soon', '2026-12-20T10:00']) {
    assert.deepEqual(validateEventDate(raw, TODAY), { ok: false, message: MESSAGES.eventDateInvalid }, raw);
  }
});

test('a date in the past or more than two years ahead is refused', () => {
  assert.deepEqual(validateEventDate('2026-12-08', TODAY), { ok: false, message: MESSAGES.eventDatePast });
  assert.deepEqual(validateEventDate('2028-12-11', TODAY), { ok: false, message: MESSAGES.eventDateFar });
});

test('the event countdown counts days, says tomorrow and party day, then disappears', () => {
  const day = (text) => new Date(`${text}T12:00:00`);
  assert.equal(eventCountdown({ name: 'Office Party', eventDate: '2026-12-22' }, day('2026-12-10')), '12 days until Office Party!');
  assert.equal(eventCountdown({ name: 'Office Party', eventDate: '2026-12-22' }, day('2026-12-21')), "1 day until Office Party: it's tomorrow!");
  assert.equal(eventCountdown({ name: 'Office Party', eventDate: '2026-12-22' }, day('2026-12-22')), "It's party day for Office Party!");
  assert.equal(eventCountdown({ name: 'Office Party', eventDate: '2026-12-22' }, day('2026-12-23')), null);
  assert.equal(eventCountdown({ name: 'Office Party', eventDate: null }, day('2026-12-10')), null);
  assert.equal(eventCountdown(null, day('2026-12-10')), null);
  assert.equal(eventCountdown({ name: 'X', eventDate: '2026-12-22' }, null), null, 'pages built once pass no day');
});

const DAY = 24 * 60 * 60 * 1000;
const at = (iso, days) => new Date(Date.parse(iso) + days * DAY).toISOString();

test('cleanup rules: 30 days after the date; without one 30 days after the draw or 90 after creation', () => {
  assert.equal(EXPIRY.afterDateDays, 30);
  assert.equal(EXPIRY.afterDrawDays, 30);
  assert.equal(EXPIRY.openDays, 90);
  const created = '2026-10-01T10:00:00.000Z';
  const events = [
    { eventId: 'dated', eventDate: '2026-12-01', createdAt: created, drawnAt: null },
    { eventId: 'dated-drawn', eventDate: '2027-01-15', createdAt: created, drawnAt: '2026-11-01T10:00:00.000Z' },
    { eventId: 'drawn', eventDate: null, createdAt: created, drawnAt: '2026-12-05T10:00:00.000Z' },
    { eventId: 'open', eventDate: null, createdAt: created, drawnAt: null }
  ];
  assert.deepEqual(expiredEventIds(events, '2026-12-30T09:00:00.000Z'), [], 'nothing is due yet');
  assert.deepEqual(expiredEventIds(events, '2026-12-31T00:00:00.000Z'), ['dated', 'open'], 'the date + 30 days, creation + 90 days');
  assert.deepEqual(expiredEventIds(events, at('2026-12-05T10:00:00.000Z', 30)), ['dated', 'drawn', 'open']);
  assert.deepEqual(expiredEventIds(events, '2027-02-14T00:00:00.000Z'), ['dated', 'dated-drawn', 'drawn', 'open'], 'a date wins over the draw');
});

test('in demo mode, visitor events go a day after creation and the sample event is never cleaned up', () => {
  const events = [
    { eventId: 'sample', eventDate: null, createdAt: '2026-01-01T00:00:00.000Z', drawnAt: null },
    { eventId: 'visitor', eventDate: '2027-06-01', createdAt: '2026-12-10T10:00:00.000Z', drawnAt: null }
  ];
  const options = { demoEventId: 'sample' };
  assert.deepEqual(expiredEventIds(events, at('2026-12-10T10:00:00.000Z', 0.9), options), []);
  assert.deepEqual(expiredEventIds(events, at('2026-12-10T10:00:00.000Z', 1), options), ['visitor']);
});

test('SANTA_MAX_EVENTS defaults to 50 and takes a whole number from 1 to 1000', () => {
  const base = { SANTA_BASE_URL: 'https://pc.example.test' };
  assert.equal(loadSettings(base).maxEvents, 50);
  assert.equal(loadSettings({ ...base, SANTA_MAX_EVENTS: '5' }).maxEvents, 5);
  for (const bad of ['0', '1001', 'lots', '2.5']) {
    assert.throws(() => loadSettings({ ...base, SANTA_MAX_EVENTS: bad }), (error) =>
      error instanceof SettingsError && error.message === `SANTA_MAX_EVENTS must be a whole number from 1 to 1000 (got "${bad}").`);
  }
});

test('start-up lines with several events point to the hosting-computer page instead of one link', () => {
  assert.deepEqual(startupLines({ baseUrl: 'https://pc.example.test', mainPort: 8080, hostPort: 8081, organizerSecret: null, eventCount: 3, maxEvents: 50 }), [
    '3 of 50 events are set up. Their organizer links are on http://127.0.0.1:8081/organizer (this computer only).'
  ]);
});
