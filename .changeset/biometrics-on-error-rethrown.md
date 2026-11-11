---
"@byarcadia-app/biometrics": patch
---

A throw from the app's `onError` no longer rejects `canAuthenticate()` or `authenticate()`: the call reads `false`, as for any SDK throw, and the error is rethrown on a later task, where React Native's global handler, and Sentry with it, receives it.
