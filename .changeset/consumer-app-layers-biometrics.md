---
"@byarcadia-app/biometrics": patch
---

The README and the agent skill show their examples in the Layers of a Consumer App's `src/` (ADR 0012): the calls live in `src/infra/biometrics/index.ts`, and the cover in the module that owns the lock, `src/modules/app-lock/`. The skill keeps the layout an app already has and never moves its files. No API changes.
