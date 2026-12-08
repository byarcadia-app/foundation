---
"@byarcadia-app/payments": patch
---

The README and the agent skill show their examples in the Layers of a Consumer App's `src/` (ADR 0012): the root layout is `src/app/_layout.tsx`, and it imports `captureException` from `@/infra/error-reporting`. The skill keeps the layout an app already has and never moves its files. No API changes.
