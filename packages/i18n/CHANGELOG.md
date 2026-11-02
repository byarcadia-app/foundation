# @byarcadia-app/i18n

## 0.1.1

### Patch Changes

- 43f5405: The setup in the README installs expo-localization with `pnpm expo install`, so its version follows
  the app's Expo SDK.

## 0.1.0

### Minor Changes

- 6a54b64: First release. `createI18n(config)` takes the app's resources, its fallback language, a plural rule
  for each language and `getLocales` from expo-localization. It returns the options for the app's own
  i18next `init`, `getDeviceLanguage` and `isSupportedLanguage`, typed by the languages of the
  resources. Where the engine has no `Intl.PluralRules`, as on Hermes, or miscounts a language, it
  installs a shim built from the rules. `englishPluralRule` and `polishPluralRule` ship with it.
