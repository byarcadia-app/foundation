---
"@byarcadia-app/error-reporting": patch
---

The setup in the README has the app list `@sentry/react-native` under `expo.install.exclude`, so
Expo's version check leaves Sentry 8 alone while the app's Expo SDK pins a lower major.
