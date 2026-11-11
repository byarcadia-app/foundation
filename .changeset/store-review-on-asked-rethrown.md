---
"@byarcadia-app/store-review": patch
---

A throw from `onAsked` is rethrown on a later task, where React Native's global handler, and Sentry with it, receives it. Before, the Package dropped it. The ask stays spent either way.
