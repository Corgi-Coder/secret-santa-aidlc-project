// Whimsical touches, pure (owner request 2026-12-23). Santa code names are
// built from fixed word lists only, so a seed can never put typed text on a
// page (NFR3.1). The countdown is given its day; nothing here reads a clock.

export const CODE_NAME_ADJECTIVES = [
  'Twinkly', 'Jolly', 'Frosty', 'Sparkly', 'Cosy', 'Merry', 'Snowy', 'Sneaky',
  'Glittery', 'Toasty', 'Jingly', 'Fluffy', 'Cheery', 'Velvet', 'Peppermint', 'Starlit'
];

export const CODE_NAME_NOUNS = [
  'Pinecone', 'Snowflake', 'Reindeer', 'Gingerbread', 'Mitten', 'Penguin', 'Sleigh', 'Candycane',
  'Snowman', 'Elf', 'Chestnut', 'Icicle', 'Nutcracker', 'Stocking', 'Pudding', 'Walrus'
];

// FNV-1a, 32 bits: a small, steady hash so a guest keeps the same name.
function hash(text) {
  let value = 0x811c9dc5;
  for (const character of String(text)) {
    value ^= character.codePointAt(0);
    value = Math.imul(value, 0x01000193) >>> 0;
  }
  return value;
}

export function codeName(seed) {
  const value = hash(seed);
  const adjective = CODE_NAME_ADJECTIVES[value % CODE_NAME_ADJECTIVES.length];
  const noun = CODE_NAME_NOUNS[(value >>> 16) % CODE_NAME_NOUNS.length];
  return `Agent ${adjective} ${noun}`;
}

// Sleeps until Christmas from 1 to 24 December, "Merry Christmas!" on the
// 25th, and null on any other day (or no day), so no band is shown.
export function christmasCountdown(today) {
  if (!(today instanceof Date) || Number.isNaN(today.getTime()) || today.getMonth() !== 11) {
    return null;
  }
  const day = today.getDate();
  if (day === 25) {
    return 'Merry Christmas!';
  }
  if (day > 25) {
    return null;
  }
  const sleeps = 25 - day;
  return sleeps === 1 ? "1 sleep until Christmas — it's Christmas Eve!" : `${sleeps} sleeps until Christmas!`;
}

// Owner request 2026-12-24: the event countdown beside the Christmas one,
// only when the organizer gave a party date (YYYY-MM-DD). Counts calendar
// days from `today`'s own date; null once the day has passed.
export function eventCountdown(event, today) {
  if (!event?.eventDate || !(today instanceof Date) || Number.isNaN(today.getTime())) {
    return null;
  }
  const [year, month, day] = event.eventDate.split('-').map(Number);
  const days = Math.round((Date.UTC(year, month - 1, day) - Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) / 86400000);
  if (days < 0) {
    return null;
  }
  if (days === 0) {
    return `It's party day for ${event.name}!`;
  }
  return days === 1 ? `1 day until ${event.name}: it's tomorrow!` : `${days} days until ${event.name}!`;
}
