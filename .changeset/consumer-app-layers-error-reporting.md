---
"@byarcadia-app/error-reporting": patch
---

The README and the agent skill show their examples in the Layers of a Consumer App's `src/` (ADR 0012): the Sentry init is a file of its own, `src/infra/error-reporting/sentry.ts`, which the root layout imports first, and the reporter and the crash screen live in `src/infra/error-reporting/`. The skill keeps the layout an app already has and never moves its files. No API changes.
