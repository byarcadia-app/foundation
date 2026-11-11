---
"@byarcadia-app/store-review": minor
---

**Breaking:** a throw from `onAsked` is rethrown on a later task, where React Native's global handler, and Sentry with it, receives it. Before, the Package dropped it. In a release build an uncaught error ends the app, so a throwing `onAsked` now crashes where it ran on. The ask stays spent either way.
