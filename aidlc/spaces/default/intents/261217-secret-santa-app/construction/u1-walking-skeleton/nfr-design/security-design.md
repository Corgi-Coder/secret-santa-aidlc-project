# Security Design: U1 Walking skeleton

Inputs: `nfr-requirements/security-requirements.md` (NFR1-NFR3, NFR8, NFR9, NFR11), `nfr-requirements/tech-stack-decisions.md`, `functional-design/rules.md` (BR2.x, BR4.4, BR5.x), `inception/contract-design/contract-summary.md`.

## Access by link secret (NFR2)

- **Making secrets (NFR2.1).** `Access` asks the random source for 16 bytes and writes them as base64url without padding (22 characters). The event id is made the same way. On a unique-key clash in the store, a new value is drawn (at most 3 times, then `failed`).
- **Routing by kind (NFR2.2).** The server shell matches the first path segment (`o`, `p`, `e`) and hands the second segment to `Access.resolve`. Handlers under `/o/` continue only for kind `organizer`, under `/p/` only for kind `guest`; `/e/{id}` only when `id` equals the stored event id. Every other outcome calls one `notFound()` that sends the same S7a bytes with status 404. Lookups are by exact match in the store (NFR2.5).
- **Secret pages (NFR2.3).** A response wrapper adds `Referrer-Policy: no-referrer` and `Cache-Control: no-store` to every `/o/` and `/p/` response, including 404s and redirects. S4 and S2, which show secrets in the body, are under those paths.
- **Event link (NFR2.4).** The S3 render function receives only the event's public fields; it has no access to secrets.

## Text never runs (NFR3)

- **One escaping helper (NFR3.1).** `render.js` exposes `html` as a tagged template whose every value is escaped (`&`, `<`, `>`, `"`, `'`); a value can only skip escaping by being the output of another `html` call. Pages are built only this way.
- **Headers on every response (NFR3.2).** The server shell sets the content security policy, `X-Content-Type-Options: nosniff` and `Content-Type` with `charset=utf-8`. The CSS and JS files are served from `public/` with fixed types.
- **Page script (NFR3.3).** `site.js` only reads elements by fixed `data-testid` values and copies the text of a read-only field; it never builds markup or selectors from values.

## Forms and input (NFR9)

- **Cross-site posts.** There are no cookies, so another site can only make a guest's browser post to an address it already knows. Posts under `/o/` and `/p/` need the secret in the address, which other sites cannot know; that secret is the protection there. This matters because those pages send `Referrer-Policy: no-referrer`, under which browsers send `Origin: null` and no `Referer`, so an origin check would refuse the app's own forms. For the two posts without a secret (`POST /events`, `POST /e/{eventId}/join`), whose pages do not send that policy, the shell refuses with S7a when `Sec-Fetch-Site` is present and is not `same-origin` or `none`, or when `Origin` is present, not `null`, and does not match the public base address or the host's own local address. When both headers are missing (older browsers, tests, scripts) the post is accepted: the event id is already unguessable (BR2.1). Request tests send real browser-like header sets for each case, including `Origin: null` on a `/p/` post.
- **Static files.** Only two fixed addresses are served from disk, `/site.css` and `/site.js`, from an exact name-to-file map; no path from a request is ever joined to a folder, so path traversal cannot happen. Every HTML response, secret or not, sends `Cache-Control: no-store`, so a shared device never shows an old page.
- **Slow connections.** The server sets a 5-second limit for request headers, 10 seconds for the whole request, 5 seconds keep-alive and at most 50 open connections, so slow or idle connections through the guest route cannot hold the process.
- **Body limit (NFR9.2).** The shell reads at most 64 KB; more ends the read and answers `invalid`. Only known fields are read.
- **Limits (NFR9.1).** `logic/validate.js` trims and counts code points (`[...text].length`), and returns the exact messages from rules.md. Building blocks call it; Pages never decides validity.

## Secrecy of matches (NFR1)

- `Draw.matchFor(guestId)` queries one row by giver; no function returns all matches (NFR1.1).
- The S2 render function receives no match or answer data (NFR1.2).

## Personal data (NFR8, NFR11)

- Only the entities.md fields are stored; pages link only to `/site.css` and `/site.js` (NFR8.1).
- The log writer (observability-design.md) redacts `/o/` and `/p/` segments to `***` and never writes request bodies or error message text (NFR11.1).

## Data at rest and in transit

The database, backups and error log are plain files in the owner's user folder, protected by the computer's own account (requirements A6). All three live under the project's `data/` folder by default, and Code Generation adds `data/` (plus `*.db`, `*.db-wal`, `*.db-shm` and `*.log`) to `.gitignore`, so no personal data is ever committed or pushed to GitHub; a request test checks that `.gitignore` covers the default paths. Encryption in transit depends on the guest route and is designed in Infrastructure Design.
