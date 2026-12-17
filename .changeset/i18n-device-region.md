---
"@byarcadia-app/i18n": minor
---

`createI18n` returns `getDeviceRegion`, the region code of the device's first locale, such as `"PL"`, or `null` when it has none, read from the same `getLocales` as `getDeviceLanguage`. `DeviceLocale` gains an optional `regionCode`.
