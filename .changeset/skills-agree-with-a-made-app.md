---
"@byarcadia-app/analytics": patch
"@byarcadia-app/database": patch
"@byarcadia-app/error-reporting": patch
"@byarcadia-app/i18n": patch
"@byarcadia-app/payments": patch
"@byarcadia-app/reminders": patch
"@byarcadia-app/storage": patch
"@byarcadia-app/ui": patch
---

The README and the Package skill agree with an app made from the Starter, so a sample pasted into one passes its lint and its folder test. The setup of payments wires RevenueCat in `src/infra/payments/`, the setup of error-reporting starts Sentry in `src/infra/error-reporting/init.ts`, and the samples read keys from `src/config/env.ts`. `@/localization` exports the instance as `i18n`. Deleting all data is one deletion, of `@byarcadia-app/storage`: the wipe of the database is a step of it, and it keeps the analytics switch. The database's error screen shows the app's own words.

Nothing breaks, and an app changes nothing.
