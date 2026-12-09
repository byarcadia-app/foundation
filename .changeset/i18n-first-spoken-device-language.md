---
"@byarcadia-app/i18n": patch
---

`getDeviceLanguage` takes the first of the device's languages that the app supports, and the fallback
language only when it supports none of them. It read the first language alone, so an iPhone set to
French, then German ran an app with en, de and pl in English while iOS showed its native text, such
as a permission alert, in German.
