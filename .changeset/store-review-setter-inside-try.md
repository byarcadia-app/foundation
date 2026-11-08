---
"@byarcadia-app/store-review": patch
---

A throw from the app's `setLastAskedAt` or `onAsked` is no longer an unhandled promise rejection.
The ask drops it as it drops a `requestReview` that throws, and the next call asks again.
