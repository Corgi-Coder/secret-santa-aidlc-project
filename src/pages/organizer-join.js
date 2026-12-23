// The organizer-mode join form (US1.7, BR4.2, ADR-006): the S3 join form
// posting to /o/{secret}/join, with the note that steers the organizer here.
// U3 BR1.3: once 20 have joined, the full message replaces the form.
import { renderEventPage } from './event-page.js';

export const ORGANIZER_JOIN_NOTE = "Join here so your organizer page knows it's you."; // BR4.2 (new wording)

export function renderOrganizerJoin({ event, questions, organizerPath, values, errors, full = false }) {
  return renderEventPage({ event, questions, values, errors, action: `${organizerPath}/join`, note: ORGANIZER_JOIN_NOTE, full });
}
