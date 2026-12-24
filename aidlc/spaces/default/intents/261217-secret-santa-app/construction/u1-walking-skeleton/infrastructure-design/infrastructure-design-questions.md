# Infrastructure Design Questions: U1 Walking skeleton

Inputs: `construction/u1-walking-skeleton/nfr-design/` (all six files), `nfr-requirements/`, `functional-design/functional-spec.md`, `inception/domain-design/components.md` and `decisions.md` (ADR-004), `inception/contract-design/contract-summary.md` (C1 open question on request facts), team practices (Deployment) and the requirements' constraints ($0, no outside services beyond the guest route, GitHub private).

Settled already and carried forward (no question): the app runs on the owner's computer from `master`; nothing deploys automatically; no CI service (the CI pipeline stage was removed from the plan); backups and tags before each restart; health check from another device after each start; the app listens on `127.0.0.1` unless set otherwise.

## Q1. [Platform] How should guests reach the app on your computer?

Every option except D is a new tool needing your yes; all are free.

A. Tailscale Funnel: a free Tailscale account and app give a fixed `https://…ts.net` address that forwards to the app; works from any network, encrypts traffic, hides your home address (Recommended)
B. ngrok with its one free fixed address: similar, but the free plan shows guests a warning page before the app
C. Cloudflare quick tunnel: no account, but the address changes every time it starts, so links already shared would stop working
D. Port forwarding on your home router: no new tool, but needs router access, shows your home address, has no encryption without more setup, and breaks if your address changes
X. Other (please specify)

[Answer]: A

## Q2. [Security] How should the app tell your own computer apart from guests for the page that opens without the organizer link (US6.2, ADR-004)?

With a tunnel, guests' requests arrive at the app from your own computer, so "comes from this computer" alone would let guests in.

A. Two listening ports: the guest route only ever forwards to the main port; the page without a link is served only on a second port that the guest route never reaches, plus the usual local-address check (Recommended)
B. One port, judged by the request's address and the absence of forwarding headers that the guest route adds
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- **Guest route (Q1):** Tailscale Funnel. Tailscale is installed on the owner's computer with a free account, only when the skeleton is first run with a guest device and with the owner's yes then; Funnel forwards `https://<computer>.<tailnet>.ts.net` to the app's main port on `127.0.0.1`. `SANTA_BASE_URL` is set to that address. Funnel is turned on when the app starts for the event and off after the party.
- **Host check (Q2):** the app opens two ports on `127.0.0.1`: the main port (guests, through Funnel) and a host-only port that Funnel never forwards to; the no-link organizer page (U5) answers only on the host-only port and only for requests from the computer's own local address. A test proves the main port never serves it (ADR-004, AC6.2.2).
- **No CI service:** the "pipeline" is the local done-check (full test suite with the 80% floor, plus by-hand checks), then the merge into `master`, the backup, the tag, the restart and the health check.
- **Monitoring:** the error log and the health check by another device; no alerting service.
- **Cost:** $0 (Node.js, SQLite, Tailscale free plan).

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
