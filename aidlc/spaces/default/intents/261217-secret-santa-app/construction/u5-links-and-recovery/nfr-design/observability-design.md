# Observability Design: U5 Links and recovery

Inputs: `construction/u5-links-and-recovery/nfr-requirements/observability-requirements.md` (NFR11.2-NFR11.4), `security-requirements.md` (NFR11.1), `construction/u5-links-and-recovery/functional-design/rules.md` (BR3.1), and the code as built (`src/server.js` `main()`, `src/log.js`, `start-santa.example.ps1`).

## Start-up lines (NFR11.2)

`createApp` gains one returned function, `organizerSecret: () => access.organizerSecret()`, beside `listen` and `close`. After the existing running line, `main()` calls `app.organizerSecret()` once and prints the result of the pure `startupLines(...)`:

```
Organizer link (keep this private): https://<base>/o/<secret>
On this computer you can also open http://127.0.0.1:<bound host port>/organizer
```

or, with no event:

```
No event is set up yet. Create one at https://<base>/
```

- **Where they go.** The lines are written with `process.stdout.write`, never through `log`.
- **Which port is shown.** `<bound host port>` comes from `app.listen()`'s returned `hostUrl`.
- **`start-santa.example.ps1`** gains a comment: "Run this in a terminal window and do not redirect its output: it prints the organizer link." The cicd-pipeline restart step already runs it in a terminal.
- **Test.** The NFR11.2 test starts the real `src/server.js` as a child process with a fresh database (no event), then again after creating an event, reads standard output, and checks the error log holds no secret.

## Faults (NFR11.3)

No new code. The lookup, no-script page and host page run inside `handleWith`, which logs one line with secrets replaced by `***` and answers the fault page. The JSON lookup's fault answer is the fault page with status 500, as for U2's JSON routes. The test wraps the store passed to `createApp` so its `get` throws for a chosen statement: one that reads `guest` for the two lookups, and one that reads `event` for the host page (R-05).

## By-hand check (NFR11.4)

`unit-test-instructions.md` gains a step: with Funnel on, open `<Funnel address>/organizer` on a phone and expect the not-found page. Then, on the hosting computer, open `http://127.0.0.1:<SANTA_HOST_PORT>/organizer` and expect the short page.
