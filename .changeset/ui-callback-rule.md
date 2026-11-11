---
"@byarcadia-app/ui": minor
---

**Breaking:** a throw from the app's code is rethrown on a later task, where React Native's global handler, and Sentry with it, receives it. In a release build an uncaught error ends the app, so a throwing `onError` now crashes where it ran on. `useGuardedWrite` shows its notice and settles its promise when the app's `onError` throws, and rethrows that error. A throw from the `onError` of `createHaptics` is rethrown the same way, in place of an unhandled promise rejection.

A rejected read of Reduce Motion or Reduce Transparency keeps the last known value and reaches `UiProvider`'s `onError` as `"reduceMotion"` or `"reduceTransparency"`; called above `UiProvider`, or with no `onError`, it is rethrown on a later task instead of surfacing as an unhandled rejection. An app whose `Operation` union types `onError` adds `"reduceMotion"` and `"reduceTransparency"`. The docs say the guard of `useGuardedWrite` is per hook instance, not per screen.
