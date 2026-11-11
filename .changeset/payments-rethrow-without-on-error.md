---
"@byarcadia-app/payments": minor
---

**Breaking:** a throw from one of your callbacks is rethrown on a later task when you passed no `onError`, where React Native's global handler, and Sentry with it, receives it. Before, the Package dropped it. In a release build an uncaught error ends the app, so an app that passes no `onError` and has a throwing callback now crashes where it ran on. Pass an `onError`, or fix the callback.
