---
"@byarcadia-app/error-reporting": patch
---

An iOS app with a DSN starts. In 0.4.0 `createSentryOptions` sets `initialScope` to a function, which `@sentry/react-native` below 8.30.0 hands to the native SDK, and iOS crashes on it at every launch. The shared user comes from an integration, `SharedUser`, in `integrations`, and the options set neither `initialScope` nor `onReady`. A development build, where the SDK is off, sets no shared user.

No export changes. An app that sets its own `integrations` after the spread replaces the shared user: move them to `Sentry.addIntegration`, after `Sentry.init`.
