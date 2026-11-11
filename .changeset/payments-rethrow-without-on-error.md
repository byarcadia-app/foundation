---
"@byarcadia-app/payments": patch
---

A throw from one of your callbacks is rethrown on a later task when you passed no `onError`, where React Native's global handler, and Sentry with it, receives it. Before, the Package dropped it.
