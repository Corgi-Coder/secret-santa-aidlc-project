// Access block: link secrets and what they open (contract C2 access, BR2.x).
// Owns the link_secret table.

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

export function createAccessBlock({ store, random, now }) {
  const isTaken = (secret) =>
    store.get('SELECT 1 AS taken FROM link_secret WHERE secret = ?', secret) !== undefined;

  const createSecret = (kind, subjectId) => {
    const secret = makeUniqueToken(random, isTaken);
    store.run(
      'INSERT INTO link_secret (secret, kind, subject_id, created_at) VALUES (?, ?, ?, ?)',
      secret,
      kind,
      subjectId,
      now()
    );
    return secret;
  };

  return {
    createOrganizerSecret() {
      return createSecret('organizer', null);
    },

    createPersonalSecret(guestId) {
      return createSecret('guest', guestId);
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

    // U2 BR5.1, AC6.3.3: organizer, guest and removed-marker secrets all go,
    // so every old link resolves to none (S7a).
    clearAll() {
      store.run('DELETE FROM link_secret');
      return { kind: 'ok' };
    }
  };
}
