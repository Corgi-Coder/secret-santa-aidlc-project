<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

- 2026-12-18T01:10:00Z — The stage's AWS framing does not apply: the app runs on the owner's computer with no cloud account, so "infrastructure" means the guest route, the two listeners, settings and the local pipeline.
- 2026-12-18T01:10:00Z — Funnel forwards guests from 127.0.0.1, so ADR-004's "comes from this computer" check is not enough on its own; the listener the request arrived on is the deciding fact (requestFacts gains `listener`).

- 2026-12-18T01:20:00Z — After review R-01: the host check also requires a local Host header, so a DNS-rebinding page in the owner's browser cannot read the organizer page.

## Deviations
- 2026-12-18T01:10:00Z — cicd-pipeline.md describes the local by-hand pipeline: the CI pipeline stage was removed from the plan and no CI service is used.
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

- 2026-12-18T01:10:00Z — Tailscale Funnel over ngrok (warning page for guests), a Cloudflare quick tunnel (address changes) and port forwarding (home address shown, no TLS); costs one new tool needing the owner's yes at install time.

## Open questions
- 2026-12-18T01:10:00Z — Tailscale install and the exact Funnel commands are confirmed with the owner when the skeleton is first run with a guest device.
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
