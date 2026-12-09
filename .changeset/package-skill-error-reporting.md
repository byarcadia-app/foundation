---
"@byarcadia-app/error-reporting": patch
---

The Package skill's description leads with its trigger. The skill and README say that a Package's `onError` goes straight to `captureException` under the Package's bare operation name, and that `<area>.<action>` names the app's own operations. They drop the Expo SDK 57 branch: SDK 58 is the oldest supported, and its Sentry pin needs no `expo.install.exclude` entry.
