---
"@byarcadia-app/i18n": patch
---

The README and the agent skill show their examples in the Layers of a Consumer App's `src/` (ADR 0012): the instance lives in `src/localization/i18n.ts`, and the app imports it from `@/localization`. The skill keeps the layout an app already has and never moves its files. No API changes.
