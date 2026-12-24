# Secret Santa

A small web app for running a Secret Santa gift exchange. The organizer sets up
the event, the gift rules and a few questions for guests. Guests join from their
own phones and answer the questions. When the organizer starts the draw, each
guest unwraps a gift to see who they are buying for, along with that person's
answers.

It runs on one computer with **no dependencies at all**: plain JavaScript on
Node.js's built-in modules (`node:http`, `node:sqlite`, `node:test`).

![The organizer page, with an elf peeking over a section](docs/screenshots/organizer.png)

## What it does

**For the organizer**
- Create an event: a name, an optional party date, gift expectations, and up
  to 20 questions for guests, each required or optional.
- Several events can run at once (50 by default), each with its own links and
  guests. Old events are tidied away automatically: 30 days after the party
  date, or without a date 30 days after the draw (90 days if it never runs).
- Share one event link. Watch who joins; the page updates by itself every 10
  seconds, and a snowman waves when someone new arrives.
- Resend a guest's personal link if they lose it.
- Start the draw once at least 3 people have joined. Nobody draws themselves.
- Delete the event and everyone's details after the party.

**For guests**
- Join with a name, email and answers. Each guest gets a private link and a
  Santa code name (like *Agent Jingly Icicle*).
- Change answers or withdraw until the draw.
- After the draw, unwrap a gift to see their match and the match's answers,
  with an optional jingle.

| Join the exchange | Welcome and code name |
| --- | --- |
| ![Join form](docs/screenshots/join.png) | ![Welcome page](docs/screenshots/welcome.png) |

After the draw, each guest unwraps their match:

![Unwrapping the gift to reveal the match](docs/screenshots/gift-unwrap.gif)

**Festive extras:** falling snow, a countdown to Christmas (and to the party, when it has a date), candy-cane stripes,
an elf that peeks over the page sections every 15 to 30 seconds, and a snowman
that waves when someone new joins. All movement switches off when a device asks
for reduced motion.

| An elf peeking | The snowman waving |
| --- | --- |
| ![An elf peeking over a section's stripe](docs/screenshots/elf-peek.gif) | ![The snowman waving: Ho ho ho! Someone new joined!](docs/screenshots/snowman-wave.gif) |

## How it works

```mermaid
flowchart LR
  O[Organizer] -- creates event --> A[(App and SQLite file)]
  O -- shares event link --> G[Guest]
  G -- joins with answers --> A
  A -- personal link + code name --> G
  O -- starts the draw --> A
  A -- match revealed on personal link --> G
```

- **Three kinds of link.** The organizer link (`/o/…`) manages the event; the
  event link (`/e/…`) is shared with everyone; each guest has a personal link
  (`/p/…`). Secret links are long random codes, so only people given one can
  open it.
- **One process, two listeners.** The main listener serves guests and the
  organizer. A second, host-only listener on the same computer can show the
  organizer link again if it is lost.
- **Safe by default.** Everything people type is shown as plain text, never as
  HTML. Pages are sent with a strict Content Security Policy, and form posts
  from other sites are refused.
- **Mostly works without JavaScript.** Creating the event, joining, editing
  an entry, withdrawing, the draw and deleting all work with scripts off.
  Scripts add the organizer's editing after creation (questions, gift
  expectations, taking part), saving as you type, live updates and the
  decorations.

## Try the demo

A live demo runs at <https://santa.tailbf83dd.ts.net>. How it is hosted, and how
to check on it, update it or fix it, is in [docs/hosting.md](docs/hosting.md).

Demo mode runs a sample event with five made-up guests, so you can try both
sides without setting anything up. The sample event resets every hour, and
visitors can create their own events, which are removed after a day. To run
it yourself:

```sh
SANTA_DEMO=on SANTA_BASE_URL=http://127.0.0.1:8080 npm start
```

Then open <http://127.0.0.1:8080>.

![The demo's start page](docs/screenshots/demo-start.png)

## Run it

Needs **Node.js 22.13 or newer**. There is nothing to install.

```sh
SANTA_BASE_URL=http://127.0.0.1:8080 npm start
```

The app prints the organizer link when it starts. To let guests reach it from
their own devices, put it behind something that serves HTTPS and forwards to
`127.0.0.1:8080`, such as Tailscale Funnel or a reverse proxy, and set
`SANTA_BASE_URL` to that public address.

| Setting | Default | Meaning |
| --- | --- | --- |
| `SANTA_BASE_URL` | *(required)* | The address guests use, for example `https://santa.example.com` |
| `SANTA_PORT` | `8080` | Main listener |
| `SANTA_HOST_PORT` | `8081` | Host-only listener (`/organizer`) |
| `SANTA_DB_PATH` | `data/santa.db` | The SQLite data file |
| `SANTA_LOG_PATH` | `data/errors.log` | Error log |
| `SANTA_BACKUP_DIR` | `data/backups` | Where `npm run backup` writes copies |
| `SANTA_DEMO` | `off` | `on` runs the public demo |
| `SANTA_MAX_EVENTS` | `50` | how many events may exist at once (1 to 1000) |

`npm run backup` writes a consistent copy of the data file, safe while the app
is running.

## Tests

```sh
npm test
```

Runs about 575 tests with Node's built-in test runner and checks that line
coverage stays above 80% (it is about 98%). The tests were written before the
code they cover. Logic such as the draw is kept apart from the pages, and
randomness is passed in, so the tests can fix it.

## Project layout

```
src/
  server.js      start-up, the two listeners, security headers
  settings.js    reads the SANTA_* settings
  store.js       SQLite tables and transactions
  demo.js        demo mode
  blocks/        event, guests, draw and link rules over the store
  logic/         pure rules: validation, the draw, code names, countdown
  pages/         routes and the HTML for each page
public/          site.css and site.js
test/            one folder per unit of work
docs/            the original brief and screenshots
aidlc/           the design record: requirements, designs, decisions
```

## How it was built

Built with [AI-DLC](https://awslabs.github.io/aidlc-workflows/), a structured,
AI-assisted development workflow: requirements, user stories, design and code
generation, each reviewed and approved in turn. The full record is under
[`aidlc/`](aidlc/). See [`docs/initial-request.md`](docs/initial-request.md) for
the brief and [`docs/carried-over-decisions.md`](docs/carried-over-decisions.md)
for practices inherited from an earlier project.
