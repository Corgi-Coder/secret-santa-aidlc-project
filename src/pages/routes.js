// Pages: request handlers for U1's addresses (contract C1). Each handler
// returns a response description; the server shell sends it. Every change
// runs in one store transaction (ADR-005, NFR10.1); validity is decided by the
// building blocks, never here.
import { renderCreateEvent } from './create-event.js';
import { renderOrganizer } from './organizer.js';
import { renderEventPage } from './event-page.js';
import { renderJoinClosed } from './join-closed.js';
import { renderWelcome } from './welcome.js';
import { renderEntry } from './entry.js';
import { renderMatch } from './match.js';
import { NOT_FOUND_PAGE } from './not-found.js';

const STATUS_FOR = { invalid: 400, 'not-allowed': 409 };

export const notFound = () => ({ status: 404, html: NOT_FOUND_PAGE }); // BR2.3
const page = (status, html) => ({ status, html });
const redirect = (location) => ({ status: 303, location }); // BR5.2

// Reads only the known fields of a form (NFR9.2).
function pick(form, names) {
  return Object.fromEntries(names.map((name) => [name, form.get(name) ?? undefined]));
}

export function createRoutes({ settings, store, event, guests, draw, access }) {
  const link = (path) => `${settings.baseUrl}${path}`; // BR2.4

  // BR2.2: /o/ opens only for an organizer secret.
  const organizerEvent = (secret) => {
    if (access.resolve(secret)?.kind !== 'organizer') {
      return null;
    }
    return event.getEvent();
  };

  // BR2.2: /p/ opens only for a guest secret (U3 adds removed markers).
  const guestFor = (secret) => {
    const resolved = access.resolve(secret);
    return resolved?.kind === 'guest' ? guests.getGuest(resolved.guestId) : null;
  };

  // BR2.3: /e/ opens only with the current event id.
  const currentEvent = (eventId) => {
    const current = event.getEvent();
    return current && current.eventId === eventId ? current : null;
  };

  const organizerPage = (current, secret, message) =>
    renderOrganizer({
      event: current,
      organizerLink: link(`/o/${secret}`),
      eventLink: link(`/e/${current.eventId}`),
      drawAction: `/o/${secret}/draw`,
      message
    });

  return [
    {
      method: 'GET',
      pattern: [],
      handle: () => page(200, renderCreateEvent())
    },
    {
      // WF2 (US1.1, BR1.3)
      method: 'POST',
      pattern: ['events'],
      crossSiteCheck: true,
      handle: ({ form }) => {
        const values = pick(form, ['name', 'giftExpectations', 'takingPart']);
        const outcome = store.inTransaction(() => {
          const created = event.createEvent(values);
          if (created.kind !== 'ok') {
            return created;
          }
          return { kind: 'ok', secret: access.createOrganizerSecret() }; // BR1.3: same transaction
        });
        if (outcome.kind === 'ok') {
          return redirect(`/o/${outcome.secret}`);
        }
        const errors = outcome.kind === 'invalid' ? outcome.fields : [{ field: null, message: outcome.message }];
        return page(STATUS_FOR[outcome.kind], renderCreateEvent({ values, errors }));
      }
    },
    {
      // WF2 step 7, S2 (US1.2)
      method: 'GET',
      pattern: ['o', ':secret'],
      handle: ({ params }) => {
        const current = organizerEvent(params.secret);
        return current ? page(200, organizerPage(current, params.secret)) : notFound();
      }
    },
    {
      // WF6 (US4.3, BR4.3)
      method: 'POST',
      pattern: ['o', ':secret', 'draw'],
      handle: ({ params }) => {
        if (!organizerEvent(params.secret)) {
          return notFound();
        }
        const outcome = store.inTransaction(() => draw.runDraw());
        if (outcome.kind === 'ok') {
          return redirect(`/o/${params.secret}`);
        }
        if (outcome.kind === 'not-found') {
          return notFound();
        }
        return page(409, organizerPage(event.getEvent(), params.secret, outcome.message));
      }
    },
    {
      // WF3 (US2.2)
      method: 'GET',
      pattern: ['e', ':eventId'],
      handle: ({ params }) => {
        const current = currentEvent(params.eventId);
        if (!current) {
          return notFound();
        }
        if (current.status === 'drawn') {
          return page(200, renderJoinClosed({ event: current }));
        }
        return page(200, renderEventPage({ event: current, questions: event.listQuestions() }));
      }
    },
    {
      // WF4 (US2.2, BR3.4, BR3.5, BR1.5)
      method: 'POST',
      pattern: ['e', ':eventId', 'join'],
      crossSiteCheck: true,
      handle: ({ params, form }) => {
        if (!currentEvent(params.eventId)) {
          return notFound();
        }
        const questions = event.listQuestions();
        const answerFields = questions.map((question) => `answer-${question.questionId}`);
        const values = pick(form, ['name', 'email', ...answerFields]);
        const answers = Object.fromEntries(questions.map((question) => [question.questionId, values[`answer-${question.questionId}`]]));
        const outcome = store.inTransaction(() => guests.join({ name: values.name, email: values.email, answers }));
        if (outcome.kind === 'ok') {
          return redirect(`/p/${outcome.personalSecret}/welcome`);
        }
        if (outcome.kind === 'not-found') {
          return notFound();
        }
        const current = event.getEvent();
        if (outcome.reason === 'drawn') {
          return page(409, renderJoinClosed({ event: current }));
        }
        const errors = outcome.kind === 'invalid' ? outcome.fields : [{ field: 'email', message: outcome.message }];
        return page(STATUS_FOR[outcome.kind], renderEventPage({ event: current, questions, values, errors }));
      }
    },
    {
      // WF5 (US5.1, BR5.5, BR4.4)
      method: 'GET',
      pattern: ['p', ':secret'],
      handle: ({ params }) => {
        const guest = guestFor(params.secret);
        if (!guest) {
          return notFound();
        }
        const current = event.getEvent();
        const match = current.status === 'drawn' ? draw.matchFor(guest.guestId) : null;
        if (match) {
          return page(200, renderMatch({ event: current, match }));
        }
        const answerText = new Map(guests.getAnswers(guest.guestId).map((answer) => [answer.questionId, answer.text]));
        const answers = event.listQuestions().map((question) => ({ question: question.text, text: answerText.get(question.questionId) ?? '' }));
        return page(200, renderEntry({ event: current, guest, answers }));
      }
    },
    {
      // WF5 step 4, S4 (US2.4)
      method: 'GET',
      pattern: ['p', ':secret', 'welcome'],
      handle: ({ params }) => {
        const guest = guestFor(params.secret);
        if (!guest) {
          return notFound();
        }
        return page(200, renderWelcome({
          event: event.getEvent(),
          guestName: guest.name,
          personalLink: link(`/p/${params.secret}`),
          entryPath: `/p/${params.secret}`
        }));
      }
    }
  ];
}

// Matches a raw path against the route table; `:name` segments capture.
export function matchRoute(routes, method, path) {
  const segments = path === '/' ? [] : path.slice(1).split('/');
  for (const route of routes) {
    if (route.method !== method || route.pattern.length !== segments.length) {
      continue;
    }
    const params = {};
    const matches = route.pattern.every((part, index) => {
      if (part.startsWith(':')) {
        params[part.slice(1)] = segments[index];
        return segments[index] !== '';
      }
      return part === segments[index];
    });
    if (matches) {
      return { route, params };
    }
  }
  return null;
}
