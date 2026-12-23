// Host check (U5 BR2.1, ADR-004, NFR2.3; security-design.md Pattern 3).
// Pure: it reads only the facts it is given (NFR12.2). A request counts as
// made on the hosting computer only when it came to the host-only listener,
// from the computer's own address, with that listener's own Host on the port
// it actually bound, and with no sign of forwarding. Tailscale Funnel only
// reaches the main listener, so a guest request can never pass (BR4.1).

const LOCAL_ADDRESSES = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

// BR2.1: forwarding headers by exact name; x-forwarded-* and tailscale-* are
// matched by prefix below.
export const FORWARDING_HEADERS = new Set(['forwarded', 'via', 'x-real-ip']);

const isForwarding = (name) => {
  const lower = String(name).toLowerCase();
  return FORWARDING_HEADERS.has(lower) || lower.startsWith('x-forwarded-') || lower.startsWith('tailscale-');
};

// facts: { listener, remoteAddress, hostHeader, headerNames, boundPort }
export function isHostRequest({ listener, remoteAddress, hostHeader, headerNames = [], boundPort }) {
  if (listener !== 'host' || !LOCAL_ADDRESSES.has(remoteAddress)) {
    return false;
  }
  const host = String(hostHeader ?? '').toLowerCase();
  if (host !== `127.0.0.1:${boundPort}` && host !== `localhost:${boundPort}`) {
    return false;
  }
  return !headerNames.some(isForwarding);
}
