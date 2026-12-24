// Pages: request handlers for the app's addresses (contract C1). Each handler
// returns a response description; the server shell sends it. Every change
// runs in one store transaction (ADR-005, NFR10.1); validity is decided by the
// building blocks, never here.
//
// U2 routes carry `organizer: true`: the server shell's organizerRoute guard
// checks the organizer secret, the cross-site header and (for `body: 'json'`)
// the content type before the handler runs (U2 security-design.md). `json:
// true` marks routes whose answers, including not-found, are JSON.
//
// U5 revision 2 (BR1.2): the two personal-link lookups and their
// `crossSiteGet` flag are removed; S2 shows every link itself.
//
// U3 routes under /p/ carry `guest: true`: the server shell's guestRoute
// guard resolves the personal secret first (a removed marker never reaches a
// handler), checks the cross-site header for changes and the body, then
// hands over the resolved `guestId` (U3 security-design.md Pattern 1). A
// handler that read a body opens its own transaction and resolves the
// secret again inside it, so a withdrawal that committed meanwhile is seen
// (NFR10.4).
import { renderCreateEvent, renderEventsFull } from './create-event.js';
import { renderDemoHome } from '../demo.js';
import { renderOrganizer } from './organizer.js';
import { renderEventPage } from './event-page.js';
import { renderJoinClosed } from './join-closed.js';
import { renderWelcome } from './welcome.js';
import { renderEntryEdit } from './entry-edit.js';
import { renderWithdrawConfirm } from './withdraw.js';
import { renderMatch } from './match.js';
import { codeName } from '../logic/whimsy.js';
import { NOT_FOUND_PAGE } from './not-found.js';
import { renderOrganizerJoin } from './organizer-join.js';
import { renderDeleteConfirm, createDeleteEvent } from './delete-event.js';
import { renderDeleted } from './deleted.js';
import { renderDrawConfirm } from './draw-confirm.js';
import { drawBarState } from '../logic/draw-rules.js';
import { createOrganizerSaves, jsonAnswer, refusal, NOT_FOUND_JSON } from './organizer-saves.js';
import { orderNames, orderForPicker, createNameCollator } from '../logic/names.js';
import { pickEntryFields } from '../logic/entry.js';
import { MAX_GUESTS } from '../blocks/guests.js';
import { MAX_QUESTIONS } from '../logic/questions.js';
import { renderHostOrganizer, renderHostNoEvent, renderHostEvents } from './host-organizer.js';
import { CREATE_LIMIT, CREATE_LIMIT_MESSAGE } from '../blocks/event.js';

const HOUR_MS = 60 * 60 * 1000;

// Owner request 2026-12-24: at most CREATE_LIMIT new events in any hour,
// across the whole site (behind Tailscale Funnel every visitor arrives from
// the same address, so a per-visitor count would not work). Held in memory.
export function createCreationLimit({ now, limit = CREATE_LIMIT, windowMs = HOUR_MS }) {
  let times = [];
  const recent = () => {
    const at = Date.parse(now());
    times = times.filter((time) => at - time < windowMs);
    return at;
  };
  return {
    allowed: () => {
      recent();
      return times.length < limit;
    },
    record: () => {
      const at = recent(); // before push: recent() replaces the array
      times.push(at);
    }
  };
}

const STATUS_FOR = { invalid: 400, 'not-allowed': 409 };

export const notFound = () => ({ status: 404, html: NOT_FOUND_PAGE }); // BR2.3
const page = (status, html) => ({ status, html });
const redirect = (location) => ({ status: 303, location }); // BR5.2

// Reads only the known fields of a form (NFR9.2).
function pick(form, names) {
  return Object.fromEntries(names.map((name) => [name, form.get(name) ?? undefined]));
}

// Host feedback 2026-12-24: the create form's question rows, read up to the
// question limit; rows past it are ignored (NFR9.2).
const NEW_QUESTION_FIELDS = Array.from({ length: MAX_QUESTIONS }, (_, index) => [`question-${index + 1}`, `required-${index + 1}`]).flat();
const newQuestionRows = (values) =>
  Array.from({ length: MAX_QUESTIONS }, (_, index) => ({ text: values[`question-${index + 1}`], required: values[`required-${index + 1}`] }));

// The join form's fields: name, email and one answer per stored question.
function joinValues(form, questions) {
  const values = pick(form, ['name', 'email', ...questions.map((question) => `answer-${question.questionId}`)]);
  const answers = Object.fromEntries(questions.map((question) => [question.questionId, values[`answer-${question.questionId}`]]));
  return { values, input: { name: values.name, email: values.email, answers } };
}

export function createRoutes({ settings, store, event, guests, draw, access, log, leftovers, demo = null, now = () => new Date().toISOString() }) {
  const creationLimit = createCreationLimit({ now });
  // Owner request 2026-12-24: the form while there is room, else the full page.
  const startPage = () => (event.countEvents() >= event.maxEvents ? page(200, renderEventsFull()) : page(200, renderCreateEvent()));
  const link = (path) => `${settings.baseUrl}${path}`; // BR2.4
  const nameCollator = createNameCollator(); // made once (performance-design.md)
  const saves = createOrganizerSaves({ store, event, guests, access });
  const deleteEverything = createDeleteEvent({ store, event, guests, draw, access, settings, log });
  const isOrganizer = (secret) => access.resolve(secret)?.kind === 'organizer';

  // BR2.2: /o/ opens only for an organizer secret.
  const organizerEvent = (secret) => (isOrganizer(secret) ? event.getEvent() : null);

  // U3 NFR10.4: runs `change(guestId)` in one transaction after resolving
  // the secret again; answers { kind: 'removed' } for a removed marker and
  // { kind: 'not-found' } for anything that is not a guest secret.
  const asGuest = (secret, change) =>
    store.inTransaction(() => {
      const resolved = access.resolve(secret);
      if (resolved?.kind === 'removed') {
        return { kind: 'removed' };
      }
      return resolved?.kind === 'guest' ? change(resolved.guestId) : { kind: 'not-found' };
    });

  const entryPath = (secret) => `/p/${secret}`;

  // U3 BR2.1, NFR1.2, NFR6.2: S5 from this guest's own rows, one query each
  // for the guest, the answers and the questions. `values` overrides the
  // stored text for refused fields (BR2.4).
  const entryPage = (status, secret, guestId, { values = {}, errors, saved } = {}) => {
    const guest = guests.getGuest(guestId);
    const stored = { name: guest.name, email: guest.email };
    for (const answer of guests.getAnswers(guestId)) {
      stored[`answer-${answer.questionId}`] = answer.text;
    }
    return page(status, renderEntryEdit({
      event: event.getEvent(),
      entryPath: entryPath(secret),
      questions: event.listQuestions(),
      values: { ...stored, ...values },
      needsAnswer: new Set(guests.unansweredRequired(guestId)), // U2 BR2.4
      codeName: codeName(guestId), // owner request 2026-12-23
      errors,
      saved
    }));
  };

  // U3 BR2.5, BR3.4: once drawn, the personal link's pages show S6.
  const lockedPage = (status, secret, guestId) => {
    const match = draw.matchFor(guestId);
    return match ? page(status, renderMatch({ event: event.getEvent(), match })) : entryPage(status, secret, guestId);
  };

  // BR2.3: /e/ opens only with the current event id.
  const currentEvent = (eventId) => {
    const current = event.getEvent();
    return current && current.eventId === eventId ? current : null;
  };

  // U5 revision 2, BR1.1, AC6.1.2, NFR6.2: one row per guest with a live
  // secret, in picker order, from two reads (the guests and the live
  // secrets) joined in memory. Synchronous, with no await between them, so a
  // withdrawal or draw is wholly before or after (NFR10.1, NFR10.2); a guest
  // with no live secret at that moment gets no row. Reads only (NFR7.2).
  const linkRows = () => {
    const secrets = access.liveGuestSecrets();
    return orderForPicker(guests.listGuests(), nameCollator)
      .filter((guest) => secrets.has(guest.guestId))
      .map((guest) => ({ guestId: guest.guestId, name: guest.name, email: guest.email, link: link(entryPath(secrets.get(guest.guestId))) }));
  };

  // S2 with every U2 section; NFR6.3: one query each for names, questions,
  // answered question ids and the organizer Guest. U4: the draw bar's count
  // is the names' length (n), and the dialog's warning gets only the count
  // of people missing a required answer (k; BR2.2, NFR1.2, NFR6.2).
  const organizerPage = (current, secret, message) =>
    renderOrganizer({
      event: current,
      organizerLink: link(`/o/${secret}`),
      eventLink: link(`/e/${current.eventId}`),
      basePath: `/o/${secret}`,
      names: orderNames(guests.listNames(), nameCollator), // BR3.1
      linkRows: linkRows(), // U5 BR1.1
      questions: event.listQuestions(),
      answeredIds: new Set(guests.answeredQuestionIds()),
      joined: guests.organizerGuest() !== null, // BR4.3
      missingCount: guests.countMissingRequired(),
      message
    });

  const organizerJoinPage = (status, secret, { values, errors, full } = {}) =>
    page(status, renderOrganizerJoin({
      event: event.getEvent(),
      questions: event.listQuestions(),
      organizerPath: `/o/${secret}`,
      values,
      errors,
      full
    }));

  // U3 BR1.1, BR1.3: S3 with the count line, or the full state at 20.
  const eventPage = (status, current, questions, { values, errors } = {}) => {
    const joinedCount = guests.countGuests(); // NFR6.2: one COUNT(*)
    return page(status, renderEventPage({ event: current, questions, values, errors, joinedCount, full: joinedCount >= MAX_GUESTS }));
  };

  // Owner request 2026-12-24: in demo mode the start page explains the demo,
  // and /demo/ links lead to the current secrets (src/demo.js).
  const demoRoutes = demo
    ? [
        {
          method: 'GET',
          pattern: [],
          handle: () => (demo.hasSample() ? page(200, renderDemoHome()) : startPage())
        },
        { method: 'GET', pattern: ['new'], handle: startPage },
        ...['organizer', 'join', 'guest'].map((which) => ({
          method: 'GET',
          pattern: ['demo', which],
          handle: () => redirect(demo.linkFor(which))
        }))
      ]
    : [];

  return [
    ...demoRoutes,
    {
      // W1, BR1.1; owner request 2026-12-24: S1 whenever there is room for
      // another event.
      method: 'GET',
      pattern: [],
      handle: startPage
    },
    {
      // WF2 (US1.1); owner request 2026-12-24: within the event cap and the
      // hourly creation limit, which keeps what was typed.
      method: 'POST',
      pattern: ['events'],
      crossSiteCheck: true,
      handle: ({ form }) => {
        const values = pick(form, ['name', 'giftExpectations', 'takingPart', 'eventDate', ...NEW_QUESTION_FIELDS]);
        if (!creationLimit.allowed()) {
          return page(429, renderCreateEvent({ values, errors: [{ field: null, message: CREATE_LIMIT_MESSAGE }] }));
        }
        const outcome = store.inTransaction(() => {
          const created = event.createEvent({ ...values, questions: newQuestionRows(values) });
          if (created.kind !== 'ok') {
            return created;
          }
          return { kind: 'ok', secret: access.createOrganizerSecret(created.event.eventId) }; // BR1.3: same transaction
        });
        if (outcome.kind === 'ok') {
          creationLimit.record();
          leftovers.clear(); // U2 security-design.md: a new event clears the leftover page
          return redirect(`/o/${outcome.secret}`);
        }
        if (outcome.reason === 'full') {
          return page(409, renderEventsFull());
        }
        const errors = outcome.kind === 'invalid' ? outcome.fields : [{ field: null, message: outcome.message }];
        return page(STATUS_FOR[outcome.kind], renderCreateEvent({ values, errors }));
      }
    },
    {
      // WF2 step 7, S2 (US1.2); U2 W2.
      method: 'GET',
      pattern: ['o', ':secret'],
      handle: ({ params }) => {
        const current = organizerEvent(params.secret);
        return current ? page(200, organizerPage(current, params.secret)) : notFound();
      }
    },
    {
      // U4 W3, BR2.3: the no-script "Start the draw?" page. Its reads run in
      // one transaction, so a join, withdrawal or draw committing between
      // them cannot mix states. It never draws.
      method: 'GET',
      pattern: ['o', ':secret', 'draw'],
      organizer: true,
      body: 'none',
      handle: ({ params }) =>
        store.inTransaction(() => {
          const current = event.getEvent();
          const count = guests.countGuests();
          if (drawBarState({ count, drawn: current.status === 'drawn' }) !== 'ready') {
            return page(200, organizerPage(current, params.secret)); // the locked or too-few S2
          }
          return page(200, renderDrawConfirm({
            eventName: current.name,
            count,
            missingCount: guests.countMissingRequired(), // BR2.2
            organizerPath: `/o/${params.secret}`
          }));
        })
    },
    {
      // WF6 (US4.3, BR4.3); U4 W2 step 3, BR1.1, BR3.1. U4 adds `organizer:
      // true` (U4 security-design.md Pattern 1): U1 checked the secret here
      // but not the cross-site header. The form body is read under the limit
      // and ignored (NFR9.1). The secret is checked again inside the
      // transaction, as for the organizer join, since the body was read
      // after the guard.
      method: 'POST',
      pattern: ['o', ':secret', 'draw'],
      organizer: true,
      body: 'form',
      handle: ({ params }) => {
        const outcome = store.inTransaction(() => (isOrganizer(params.secret) ? draw.runDraw() : { kind: 'not-found' }));
        if (outcome.kind === 'ok') {
          return redirect(`/o/${params.secret}`);
        }
        if (outcome.kind === 'not-found') {
          return notFound();
        }
        // BR1.1: too-few is said once, in the draw bar (owner, 2026-12-23);
        // already-drawn keeps its top message.
        const topMessage = outcome.reason === 'too-few' ? undefined : outcome.message;
        return page(409, organizerPage(event.getEvent(), params.secret, topMessage));
      }
    },
    // U2 W3-W5: background JSON saves.
    { method: 'PATCH', pattern: ['o', ':secret', 'expectations'], organizer: true, json: true, body: 'json', handle: saves.saveExpectations },
    { method: 'POST', pattern: ['o', ':secret', 'questions'], organizer: true, json: true, body: 'json', handle: saves.addQuestion },
    { method: 'PATCH', pattern: ['o', ':secret', 'questions', ':questionId'], organizer: true, json: true, body: 'json', handle: saves.updateQuestion },
    { method: 'DELETE', pattern: ['o', ':secret', 'questions', ':questionId'], organizer: true, json: true, body: 'none', handle: saves.deleteQuestion },
    { method: 'PUT', pattern: ['o', ':secret', 'take-part'], organizer: true, json: true, body: 'json', handle: saves.setTakingPart },
    { method: 'PATCH', pattern: ['o', ':secret', 'date'], organizer: true, json: true, body: 'json', handle: saves.saveDate }, // owner request 2026-12-24
    {
      // U2 W5 step 2, BR4.2: the organizer-mode join form.
      method: 'GET',
      pattern: ['o', ':secret', 'join'],
      organizer: true,
      body: 'none',
      handle: ({ params }) => {
        if (event.isDrawn() || guests.organizerGuest()) {
          return redirect(`/o/${params.secret}`);
        }
        return organizerJoinPage(200, params.secret, { full: guests.countGuests() >= MAX_GUESTS }); // U3 BR1.3
      }
    },
    {
      // U2 W5 step 2, BR4.2, ADR-006: every join rule, plus the organizer
      // mark and choice Yes in the same transaction.
      method: 'POST',
      pattern: ['o', ':secret', 'join'],
      organizer: true,
      body: 'form',
      handle: ({ params, form }) => {
        const { values, input } = joinValues(form, event.listQuestions());
        const outcome = store.inTransaction(() => {
          if (!isOrganizer(params.secret)) {
            return { kind: 'not-found' };
          }
          const joined = guests.join(input, { asOrganizer: true });
          if (joined.kind === 'ok') {
            event.setTakingPart(true);
          }
          return joined;
        });
        if (outcome.kind === 'ok') {
          return redirect(`/p/${outcome.personalSecret}/welcome`);
        }
        if (outcome.kind === 'not-found') {
          return notFound();
        }
        if (outcome.reason === 'organizer-joined') {
          return redirect(`/o/${params.secret}`); // NFR10.3
        }
        if (outcome.reason === 'drawn') {
          return page(409, organizerPage(event.getEvent(), params.secret)); // the locked view
        }
        if (outcome.reason === 'full') {
          return organizerJoinPage(409, params.secret, { full: true }); // U3 BR1.3: a page message
        }
        const errors = outcome.kind === 'invalid' ? outcome.fields : [{ field: 'email', message: outcome.message }];
        return organizerJoinPage(STATUS_FOR[outcome.kind], params.secret, { values, errors });
      }
    },
    {
      // U2 W6 step 1: the plain confirmation page for browsers without scripts.
      method: 'GET',
      pattern: ['o', ':secret', 'delete'],
      organizer: true,
      body: 'none',
      handle: ({ params }) =>
        page(200, renderDeleteConfirm({ event: event.getEvent(), guestCount: guests.countGuests(), organizerPath: `/o/${params.secret}` }))
    },
    {
      // U2 W6 steps 2-5, BR5.1, Q3.
      method: 'POST',
      pattern: ['o', ':secret', 'delete'],
      organizer: true,
      body: 'form',
      handle: ({ params }) => {
        const outcome = deleteEverything(params.secret);
        if (outcome.kind === 'not-found') {
          return notFound(); // NFR10.2: a second delete
        }
        if (outcome.leftover.length === 0) {
          return redirect('/');
        }
        return redirect(`/deleted/${leftovers.hold(outcome.leftover)}`);
      }
    },
    {
      // U2 BR5.1, NFR2.6: the leftover-backups page; any other token is S7a.
      method: 'GET',
      pattern: ['deleted', ':token'],
      handle: ({ params }) => {
        const fileNames = leftovers.namesFor(params.token);
        return fileNames ? page(200, renderDeleted({ fileNames })) : notFound();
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
          return page(200, renderJoinClosed({ event: current })); // U3 BR1.4
        }
        return eventPage(200, current, event.listQuestions()); // U3 BR1.1, BR1.3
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
        const { values, input } = joinValues(form, questions);
        const outcome = store.inTransaction(() => guests.join(input));
        if (outcome.kind === 'ok') {
          return redirect(`/p/${outcome.personalSecret}/welcome`);
        }
        if (outcome.kind === 'not-found') {
          return notFound();
        }
        const current = event.getEvent();
        if (outcome.reason === 'drawn') {
          return page(409, renderJoinClosed({ event: current })); // U3 BR1.4
        }
        if (outcome.reason === 'full') {
          return eventPage(409, current, questions); // U3 BR1.3: the full page, no form
        }
        // U3 BR1.2, AC2.3.2: the form again with every typed value.
        const errors = outcome.kind === 'invalid' ? outcome.fields : [{ field: 'email', message: outcome.message }];
        return eventPage(STATUS_FOR[outcome.kind], current, questions, { values, errors });
      }
    },
    {
      // WF5 (US5.1, BR5.5, BR4.4): S6 once drawn; U3 W3, BR2.1: otherwise
      // the editable S5. The page's reads run in one transaction, so a
      // withdrawal or draw committing between them cannot mix states (code
      // review R2).
      method: 'GET',
      pattern: ['p', ':secret'],
      guest: true,
      body: 'none',
      handle: ({ params, guestId }) =>
        store.inTransaction(() =>
          (event.isDrawn() ? lockedPage(200, params.secret, guestId) : entryPage(200, params.secret, guestId)))
    },
    {
      // WF5 step 4, S4 (US2.4); a removed marker shows S7b (U3 BR3.3).
      method: 'GET',
      pattern: ['p', ':secret', 'welcome'],
      guest: true,
      body: 'none',
      handle: ({ params, guestId }) =>
        page(200, renderWelcome({
          event: event.getEvent(),
          guestName: guests.getGuest(guestId).name,
          personalLink: link(entryPath(params.secret)),
          entryPath: entryPath(params.secret),
          codeName: codeName(guestId) // owner request 2026-12-23
        }))
    },
    {
      // U3 W4, BR2.4, Q2: "Save changes" without scripts. Each passing field
      // is saved; refused ones come back with what was typed and their
      // message. 409 only when every refusal is email-taken.
      method: 'POST',
      pattern: ['p', ':secret'],
      guest: true,
      body: 'form',
      handle: ({ params, form }) => {
        const fields = pickEntryFields(form, event.listQuestions()); // NFR3.2
        const outcome = asGuest(params.secret, (guestId) => ({ ...guests.saveEntry(guestId, fields), guestId }));
        if (outcome.kind === 'removed') {
          return redirect(entryPath(params.secret)); // BR3.3
        }
        if (outcome.kind === 'not-found') {
          return notFound();
        }
        if (outcome.kind === 'not-allowed') {
          return lockedPage(409, params.secret, outcome.guestId); // BR2.5
        }
        if (outcome.refusals.length === 0) {
          return entryPage(200, params.secret, outcome.guestId, { saved: true });
        }
        const values = Object.fromEntries(outcome.refusals.map((item) => [item.field, fields[item.field]]));
        const errors = outcome.refusals.map((item) => ({ field: item.field, message: item.message }));
        const status = outcome.refusals.every((item) => item.reason === 'email-taken') ? 409 : 400;
        return entryPage(status, params.secret, outcome.guestId, { values, errors });
      }
    },
    {
      // U3 W3, BR2.1-BR2.3, BR2.5: one field saved as it is left. Answers
      // { value: <stored> } and nothing else (NFR1.2).
      method: 'PATCH',
      pattern: ['p', ':secret', 'fields', ':field'],
      guest: true,
      json: true,
      body: 'json',
      handle: ({ params, json }) => {
        const outcome = asGuest(params.secret, (guestId) => guests.updateField(guestId, params.field, json.value));
        if (outcome.kind === 'ok') {
          return jsonAnswer(200, { value: outcome.value });
        }
        return outcome.kind === 'removed' ? NOT_FOUND_JSON : refusal(outcome); // BR3.3: 404
      }
    },
    {
      // U3 W5, BR3.1: the confirmation page without scripts; BR3.4: S6 once
      // drawn.
      method: 'GET',
      pattern: ['p', ':secret', 'withdraw'],
      guest: true,
      body: 'none',
      handle: ({ params, guestId }) =>
        (event.isDrawn()
          ? lockedPage(200, params.secret, guestId)
          : page(200, renderWithdrawConfirm({ event: event.getEvent(), entryPath: entryPath(params.secret) })))
    },
    {
      // U3 W5, BR3.1, BR3.2, BR3.4, NFR7.2: the guest, their answers and the
      // live link go in one transaction; for the organizer's own Guest,
      // take-part switches to No in the same one (Q1). Then S7b.
      method: 'POST',
      pattern: ['p', ':secret', 'withdraw'],
      guest: true,
      body: 'form',
      handle: ({ params }) => {
        const outcome = asGuest(params.secret, (guestId) => {
          const guest = guests.getGuest(guestId);
          const removed = guests.removeGuest(guestId); // refused once drawn
          if (removed.kind === 'ok' && guest?.isOrganizer) {
            event.setTakingPart(false); // BR3.2
          }
          return { ...removed, guestId };
        });
        if (outcome.kind === 'ok' || outcome.kind === 'removed') {
          return redirect(entryPath(params.secret)); // BR3.3: a second press too
        }
        if (outcome.kind === 'not-allowed') {
          return lockedPage(409, params.secret, outcome.guestId); // BR3.4
        }
        return notFound();
      }
    }
  ];
}

// U5 W3, BR2.2, BR2.3: GET /organizer on the host-only listener, after the
// server shell's host check (BR2.1). Two reads, no write (NFR7.2): the event,
// then the organizer secret. After a delete both are gone, so the no-event
// page shows (NFR8.1).
// Owner request 2026-12-24: with two or more events, a list of them all.
export function createHostPage({ settings, event, access, localUrl }) {
  return () => {
    const events = event.listEvents();
    if (events.length > 1) {
      const secrets = access.organizerSecretsByEvent();
      return page(200, renderHostEvents({
        events: events.map((item) => ({ name: item.name, eventDate: item.eventDate, organizerLink: `${settings.baseUrl}/o/${secrets.get(item.eventId)}` })),
        maxEvents: event.maxEvents,
        createUrl: localUrl()
      }));
    }
    const current = event.getEvent();
    const secret = current ? access.organizerSecret() : null;
    if (!current || !secret) {
      return page(200, renderHostNoEvent({ createUrl: localUrl() }));
    }
    return page(200, renderHostOrganizer({ event: current, organizerLink: `${settings.baseUrl}/o/${secret}` }));
  };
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
