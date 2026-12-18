# Performance Design: U1 Walking skeleton

Inputs: `nfr-requirements/performance-requirements.md` (NFR4-NFR6), `nfr-requirements/tech-stack-decisions.md`, `functional-design/functional-spec.md`.

- **Latency budget (NFR6.1).** With at most 20 guests and 20 questions, each page needs at most four small queries (event, guests or one guest, questions, answers or one match). Prepared statements are made once at start-up and reused. No cache: data is tiny and a cache would risk showing stale state after the draw. Budget per request: under 50 ms at the host, far inside 1 second.
- **Draw (NFR6.2).** `computeMatches` for 20 people needs on average about 2.7 shuffles (1/e chance per shuffle of no fixed point); storing 20 rows in one transaction is a few milliseconds.
- **Page weight (NFR6.3).** One HTML response, `site.css` and `site.js`, each under 50 KB, served from memory after the first read with a short `Cache-Control: max-age=300` for the two static files only; every HTML page sends `no-store` (security-design.md). No fonts or images beyond inline-free CSS shapes.
- **Accessibility (NFR4.1, NFR4.2).** Render functions use native `form`, `label`, `input`, `textarea`, `fieldset`/`legend` and `button`; the shared frame puts the skip link first; the error summary is a `role="alert"` region linking to each field; the Copy status is an `aria-live="polite"` region. Layout uses one column with relative units so 200% zoom reflows.
- **Devices (NFR5.1).** CSS is mobile-safe from 320 px (`max-width: 100%`, `overflow-wrap: anywhere` on typed text). Every action is a plain form post; `site.js` only adds Copy and the "…ing" button state.
- **Measurement.** A request test seeds 20 guests and a draw, sends 100 mixed requests one after another and asserts the 95th slowest is under 1,000 ms.
