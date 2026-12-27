---
"@byarcadia-app/error-reporting": minor
---

A report carries no id of the install. The Sentry SDK adds a random one it keeps to every event with no user, so `createSentryOptions` sets one user, `app`, for every install, through `initialScope` and `onReady`. An app that passes its own `initialScope` or `onReady` after the spread replaces that.

Sessions are off: `enableAutoSessionTracking` is `false`, so only errors leave the device. Sentry stops showing the crash-free rate, and counts one affected user for each issue. An app that wants the sessions back sets the option after the spread, and says so in its privacy policy.
