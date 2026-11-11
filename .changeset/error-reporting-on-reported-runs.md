---
"@byarcadia-app/error-reporting": patch
---

The error boundary calls `onReported` also when the reporter's `captureException` throws, so the app hides its splash screen whether or not Sentry works. A throw from `captureException` or from `onReported` is rethrown on a later task, and the crash screen still draws.
