// Shared test helpers for U3 (NFR12.1). Re-exports U2's helpers and adds a
// join that answers the personal path, the entry address, and a form post
// with the headers a browser sends from a no-referrer page.
export {
  startTestApp,
  seedGuests,
  saveJson,
  fixedRandom,
  seedQuestions,
  rawRequest,
  valueOf,
  createEventVia,
  currentEventId,
  organizerPath,
  organizerUrl,
  TEST_BASE_URL
} from '../u2/helpers.js';

import { currentEventId } from '../u2/helpers.js';

// A form post as the browser sends it from the app's own pages:
// Sec-Fetch-Site same-origin and, under no-referrer, Origin null. Redirects
// are never followed.
export function postForm(url, form, headers = {}) {
  return fetch(url, {
    method: 'POST',
    redirect: 'manual',
    headers: {
      'content-type': 'application/x-www-form-urlencoded',
      'sec-fetch-site': 'same-origin',
      origin: 'null',
      ...headers
    },
    body: new URLSearchParams(form).toString()
  });
}

// Joins through the public form; `answers` maps question ids to text.
// Answers the personal path "/p/{secret}".
export async function joinAs(app, { name, email, answers = {} }) {
  const fields = { name, email };
  for (const [questionId, text] of Object.entries(answers)) {
    fields[`answer-${questionId}`] = text;
  }
  const response = await postForm(`${app.mainUrl}/e/${currentEventId(app.store)}/join`, fields);
  if (response.status !== 303) {
    throw new Error(`join answered ${response.status}`);
  }
  return response.headers.get('location').replace(/\/welcome$/, '');
}

// The secret part of a personal path "/p/{secret}".
export const secretOf = (personalPath) => personalPath.split('/')[2];

// The entry address for a secret.
export const entryUrl = (app, secret) => `${app.mainUrl}/p/${secret}`;

// Every table's rows, to show that a refused request changed nothing.
export function snapshot(store) {
  return JSON.stringify(
    ['event', 'question', 'guest', 'answer', 'link_secret', '"match"'].map((table) => store.all(`SELECT * FROM ${table} ORDER BY 1`))
  );
}

// Character references the escaping helper writes, turned back for reading.
export const decode = (page) => page.replaceAll('&#39;', "'").replaceAll('&quot;', '"').replaceAll('&amp;', '&');
