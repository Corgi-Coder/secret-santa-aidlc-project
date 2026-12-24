// Demo mode (owner request 2026-12-24, SANTA_DEMO=on): a public demo for
// people who find the project on GitHub. A sample event with questions and
// five made-up guests is seeded at start and every hour, so visitors can try
// the organizer and guest sides, run the draw, and leave it for the next.
// Owner request 2026-12-24 (several events): only the sample event is reset;
// visitors may also create their own events, which the hourly cleanup
// removes a day after they were made (src/logic/expiry.js).
import { html, layout } from './pages/render.js';
import { removeEventRows } from './cleanup.js';

export const DEMO_RESET_MS = 60 * 60 * 1000;

export const DEMO_EVENT = {
  name: 'Demo Office Party',
  giftExpectations: 'Spend about $25. Handmade gifts are welcome too.'
};

const DEMO_QUESTIONS = [
  { text: "What's your favourite colour?", required: 'required' },
  { text: 'Any allergies or things to avoid?', required: 'optional' },
  { text: 'A hobby you would love a gift for?', required: 'required' }
];

// Made-up people; only example.com addresses. The first is the sample guest.
export const DEMO_GUESTS = [
  { name: 'Avery Chen', email: 'avery@example.com', answers: ['Forest green', 'Peanuts', 'Bouldering'] },
  { name: 'Jordan Patel', email: 'jordan@example.com', answers: ['Navy blue', '', 'Board games'] },
  { name: 'Sam Rivera', email: 'sam@example.com', answers: ['Sunflower yellow', 'Nothing scented, please', 'Baking'] },
  { name: 'Morgan Lee', email: 'morgan@example.com', answers: ['Plum', '', 'Gardening'] },
  { name: 'Riley Brooks', email: 'riley@example.com', answers: ['Cherry red', 'Dairy', 'Film photography'] }
];

// Fixed text only: nothing a visitor types reaches the banner.
export const DEMO_BANNER = `<div class="demo-banner" role="note" data-testid="demo-banner"><strong>Live demo: the sample event resets every hour and other events are removed after a day, so please don't enter real names or emails.</strong> <a href="/demo/organizer">Organizer page</a> · <a href="/demo/join">Join as a guest</a> · <a href="/demo/guest">A guest's page</a></div>`;

// Puts the banner straight after the page header, once.
export function withDemoBanner(page) {
  return page.replace('</header>\n', `</header>\n${DEMO_BANNER}\n`);
}

export function renderDemoHome() {
  const body = html`<h1>Try the Secret Santa app</h1>
<p>This is a working copy of a small Secret Santa app. Five sample guests have already joined a sample event, so you can try both sides.</p>
<ol class="demo-steps">
<li><a href="/demo/organizer"><strong>Open the organizer page</strong></a>: see who joined, edit the questions and gift expectations, then start the draw.</li>
<li><a href="/demo/join"><strong>Join as a guest</strong></a>: answer the questions and get your own link and Santa code name. Joining closes once the draw has run.</li>
<li><a href="/demo/guest"><strong>Open a guest's page</strong></a>: before the draw it shows their answers; after it, unwrap the gift to see who they are buying for.</li>
<li><a href="/new"><strong>Create your own event</strong></a>: it gets its own links, and it is removed a day later.</li>
</ol>
<p>The sample event goes back to the start every hour.</p>`;
  return layout({ title: 'Try the Secret Santa app', body });
}

// Removes the previous sample event's rows (if any) and seeds a fresh one,
// in one transaction; other events are left alone. The sample event never
// counts against the event cap. Answers the new event id and the sample
// guest's personal secret.
export function resetDemo({ store, scope, event, guests, draw, access }, previousEventId = null) {
  return store.inTransaction(() => {
    if (previousEventId) {
      scope.run(previousEventId, () => removeEventRows({ event, guests, draw, access }));
    }
    const created = event.createEvent({ ...DEMO_EVENT, takingPart: 'no', questions: DEMO_QUESTIONS }, { ignoreCap: true });
    if (created.kind !== 'ok') {
      throw new Error(`demo event refused: ${created.kind}`);
    }
    const { eventId } = created.event;
    return scope.run(eventId, () => {
      access.createOrganizerSecret(eventId);
      const ids = event.listQuestions().map((question) => question.questionId);
      const secrets = DEMO_GUESTS.map((guest) => {
        const answers = Object.fromEntries(ids.map((id, index) => [id, guest.answers[index]]));
        const joined = guests.join({ name: guest.name, email: guest.email, answers });
        if (joined.kind !== 'ok') {
          throw new Error(`demo guest refused: ${joined.kind}`);
        }
        return joined.personalSecret;
      });
      return { eventId, guestSecret: secrets[0] };
    });
  });
}

// The demo's running parts: the hourly reset and the current links.
export function createDemo(blocks, timers) {
  let sampleGuestSecret = null;
  let sampleEventId = null;
  let interval = null;
  const reset = () => {
    ({ eventId: sampleEventId, guestSecret: sampleGuestSecret } = resetDemo(blocks, sampleEventId));
  };
  return {
    start() {
      reset();
      interval = timers.setInterval(reset, DEMO_RESET_MS);
      interval.unref?.();
    },
    stop() {
      if (interval) {
        timers.clearInterval(interval);
        interval = null;
      }
    },
    // The sample event's id, which the cleanup leaves alone.
    eventId: () => sampleEventId ?? undefined,
    // True while the sample event exists (a visitor may have deleted it).
    hasSample: () => blocks.scope.run(sampleEventId ?? '', () => blocks.event.getEvent() !== null),
    // The current address for each /demo/ link, or '/' when a visitor has
    // deleted the sample event.
    linkFor(which) {
      return blocks.scope.run(sampleEventId ?? '', () => {
        const current = blocks.event.getEvent();
        if (!current) {
          return '/';
        }
        if (which === 'organizer') {
          return `/o/${blocks.access.organizerSecret()}`;
        }
        if (which === 'join') {
          return `/e/${current.eventId}`;
        }
        return sampleGuestSecret ? `/p/${sampleGuestSecret}` : '/';
      });
    }
  };
}
