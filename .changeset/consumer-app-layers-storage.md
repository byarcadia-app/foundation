---
"@byarcadia-app/storage": patch
---

The README and the agent skill show their examples in the Layers of a Consumer App's `src/` (ADR 0012): the storage lives in `src/infra/storage/index.ts`. The skill keeps the layout an app already has and never moves its files. No API changes.
