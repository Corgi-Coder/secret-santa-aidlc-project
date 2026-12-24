// Access block: link secrets and what they open (contract C2 access, BR2.x).
// Owns the link_secret table. Owner request 2026-12-24: each secret records
// its event, and the lists and clearAll are limited to `scope.eventId`.
import { isHostRequest } from '../logic/host-check.js';

const TOKEN_BYTES = 16; // BR2.1, NFR2.1: 128 bits
const MAX_ATTEMPTS = 3; // security-design.md: draw again at most 3 times

// BR2.1: 16 bytes from the random source, written as 22 base64url characters.
export function makeToken(random) {
  return Buffer.from(random.bytes(TOKEN_BYTES)).toString('base64url');
}

// Draws a token until `isTaken` says it is free; fails after MAX_ATTEMPTS.
export function makeUniqueToken(random, isTaken) {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const token = makeToken(random);
    if (!isTaken(token)) {
      return token;
    }
  }
  throw new Error(`could not make a unique token in ${MAX_ATTEMPTS} attempts`);
}

export function createAccessBlock({ store, random, now, scope = { eventId: null } }) {
  const isTaken = (secret) =>
    store.get('SELECT 1 AS taken FROM link_secret WHERE secret = ?', secret) !== undefined;

  const createSecret = (kind, subjectId, eventId) => {
    const secret = makeUniqueToken(random, isTaken);
    store.run(
      'INSERT INTO link_secret (secret, kind, subject_id, created_at, event_id) VALUES (?, ?, ?, ?, ?)',
      secret,
      kind,
      subjectId,
      now(),
      eventId ?? null
    );
    return secret;
  };

  return {
    // Owner request 2026-12-24: for the event just created, or the scope's.
    createOrganizerSecret(eventId = scope.eventId) {
      return createSecret('organizer', null, eventId);
    },

    // The guest's own event, read from the guest row.
    createPersonalSecret(guestId) {
      const row = store.get('SELECT event_id FROM guest WHERE guest_id = ?', guestId);
      return createSecret('guest', guestId, row?.event_id);
    },

    // Owner request 2026-12-24: the event a secret belongs to, or null; the
    // server shell scopes each /o/ and /p/ request with it.
    eventIdOf(secret) {
      if (typeof secret !== 'string' || secret === '') {
        return null;
      }
      return store.get('SELECT event_id FROM link_secret WHERE secret = ?', secret)?.event_id ?? null;
    },

    // Owner request 2026-12-24: every organizer secret by event, for the
    // hosting-computer page; never scoped.
    organizerSecretsByEvent() {
      const rows = store.all("SELECT event_id, secret FROM link_secret WHERE kind = 'organizer'");
      return new Map(rows.map((row) => [row.event_id, row.secret]));
    },

    // BR2.2, NFR2.5: an exact lookup in the store; callers check the kind.
    resolve(secret) {
      if (typeof secret !== 'string' || secret === '') {
        return null;
      }
      const row = store.get('SELECT kind, subject_id FROM link_secret WHERE secret = ?', secret);
      if (!row) {
        return null;
      }
      if (row.kind === 'guest') {
        return { kind: 'guest', guestId: row.subject_id };
      }
      return { kind: row.kind };
    },

    // BR2.6: the secret stays as a removed marker that opens no entry.
    revokePersonalSecret(guestId) {
      store.run(
        "UPDATE link_secret SET kind = 'removed' WHERE kind = 'guest' AND subject_id = ?",
        guestId
      );
      return { kind: 'ok' };
    },

    // U5 BR1.2, NFR1.2: the guest's live personal secret, or null when the
    // guest is unknown or withdrawn (a withdrawn guest has only a removed
    // marker). Read only (NFR7.2). Kept for C2; since revision 2 no page
    // calls it (S2 reads every secret at once with liveGuestSecrets).
    personalSecretFor(guestId) {
      if (typeof guestId !== 'string' || guestId === '') {
        return null;
      }
      const row = store.get("SELECT secret FROM link_secret WHERE kind = 'guest' AND subject_id = ?", guestId);
      return row ? row.secret : null;
    },

    // U5 revision 2, BR1.1, NFR6.2: every live guest secret in one read, as
    // a Map of guestId to secret. A withdrawn guest has only a removed marker,
    // so is absent. Read only (NFR7.2).
    liveGuestSecrets() {
      const rows = store.all("SELECT subject_id, secret FROM link_secret WHERE kind = 'guest' AND (?1 IS NULL OR event_id = ?1)", scope.eventId);
      return new Map(rows.map((row) => [row.subject_id, row.secret]));
    },

    // U5 BR2.2, BR3.1: the one organizer secret, or null with no event.
    organizerSecret() {
      const row = store.get("SELECT secret FROM link_secret WHERE kind = 'organizer' AND (?1 IS NULL OR event_id = ?1)", scope.eventId);
      return row ? row.secret : null;
    },

    // U5 BR2.1, C2: delegates to the pure check (NFR12.2).
    isHostRequest(facts) {
      return isHostRequest(facts);
    },

    // U2 BR5.1, AC6.3.3: organizer, guest and removed-marker secrets all go,
    // so every old link resolves to none (S7a).
    clearAll() {
      store.run('DELETE FROM link_secret WHERE (?1 IS NULL OR event_id = ?1)', scope.eventId);
      return { kind: 'ok' };
    }
  };
}
