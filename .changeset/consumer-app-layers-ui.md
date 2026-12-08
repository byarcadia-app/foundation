---
"@byarcadia-app/ui": patch
---

The README and the agent skill show their examples in the Layers of a Consumer App's `src/` (ADR 0012): the haptics and the color scheme live in `src/infra/haptics/` and `src/infra/color-scheme/`, and the root layout reads its labels from `@/localization`. The skill keeps the layout an app already has and never moves its files. No API changes.
