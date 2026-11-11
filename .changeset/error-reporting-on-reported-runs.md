---
"@byarcadia-app/error-reporting": minor
---

**Breaking:** a throw from `captureException` or from `onReported` in the error boundary is rethrown on a later task, where React Native's global handler, and Sentry with it, receives it. In a release build an uncaught error ends the app, so a throwing `onReported` now crashes where it ran on. The crash screen still draws, and `onReported` runs also when `captureException` throws, so the app hides its splash screen whether or not Sentry works.
