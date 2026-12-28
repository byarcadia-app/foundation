---
"@byarcadia-app/error-reporting": minor
---

A native crash report carries less of what the app did not mean to send. It never passes `beforeSend`, so `createSentryOptions` keeps these off the native SDK itself: `extra`, the breadcrumbs whose category is not listed, and the breadcrumbs the native SDK records by itself, such as the title of each screen on iOS. The message of the crash and an id of the device still arrive: the Topic file `references/sentry-options.md` lists all a native crash carries, for the app's privacy policy.

A JavaScript error no longer carries `app.device_app_hash` or `device.id`, which iOS and Android add and which stay the same from report to report. A development build no longer starts the native SDK, as Android's sends a native crash even with `enabled: false`.

Nothing breaks: no export or type changes, and an app that passes the options as they are and lists only `expo.updates` changes nothing. Three setups need a look:

- A native breadcrumb category in `keptBreadcrumbCategories`, such as `app.lifecycle` or `device.event`, stops arriving. An app that needs it sets that native option to `true` after the spread; the Topic file names each one.
- An app that sets its own `integrations` after the spread replaces the new `NativeScope` integration too: move them to `Sentry.addIntegration`, after `Sentry.init`.
- An app that sets `enabled: true` after the spread to report from development also sets `enableNative: true`.
