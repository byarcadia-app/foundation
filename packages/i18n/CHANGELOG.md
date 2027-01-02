# @byarcadia-app/i18n

## 0.6.0

### Minor Changes

- ea7a0fa: The Package ships `frenchPluralRule`, `spanishPluralRule` and `dutchPluralRule`, so an app in one of
  these languages writes no rule of its own. A French or Spanish bundle holds `_one`, `_many` and
  `_other` for each plural key, where `_many` is for a whole number of millions; a Dutch bundle holds
  `_one` and `_other`. Nothing breaks: the English and Polish rules count as before.

## 0.5.1

### Patch Changes

- b29b22b: The README and the Package skill agree with an app made from the Starter, so a sample pasted into one passes its lint and its folder test. The setup of payments wires RevenueCat in `src/infra/payments/`, the setup of error-reporting starts Sentry in `src/infra/error-reporting/init.ts`, and the samples read keys from `src/config/env.ts`. `@/localization` exports the instance as `i18n`. Deleting all data is one deletion, of `@byarcadia-app/storage`: the wipe of the database is a step of it, and it keeps the analytics switch. The database's error screen shows the app's own words.

  Nothing breaks, and an app changes nothing.

## 0.5.0

### Minor Changes

- ad17ec6: An app holds the soft hyphens of its long words in a test. `softHyphenFaults`, from the new `@byarcadia-app/i18n/testing` entry, names each word of a bundle over eleven letters, or `longest`, that holds no soft hyphen where it may break, and each soft hyphen in the keys the app lists under `offScreen`, whose texts are printed, exported, shared or saved. A soft hyphen in a text that an exported one nests with `$t(key)` counts too. A key under `whole` keeps its words whole. Nothing breaks.

  ```ts
  expect(softHyphenFaults(de, { offScreen: ["export"], whole: ["tabs"] })).toEqual([]);
  ```

  "Long words at the largest text sizes" in `references/soft-hyphens.md` of the Package skill holds the rule and where the limit comes from.

## 0.4.1

### Patch Changes

- f0a8188: Each export is documented in a Topic file of the Package skill, under
  `skills/byarcadia-app-i18n/references/`. The README holds no export docs: it is the entry page, and
  its Exports table links each export to its Topic file.

## 0.4.0

### Minor Changes

- 08b29d9: `createI18n` returns `getDeviceRegion`, the region code of the device's first locale, such as `"PL"`, or `null` when it has none, read from the same `getLocales` as `getDeviceLanguage`. `DeviceLocale` gains an optional `regionCode`.

## 0.3.0

### Minor Changes

- 09ea87d: Add the type-only exports `SameKeys`, `HasPluralForms` and `PluralSuffix`. An app asserts at compile time that each language bundle holds the keys of English, plural suffixes aside, and the plural forms its language needs.

### Patch Changes

- d0c11a2: Copy the "Checking bundles at compile time" and "Days opened" README sections into the Package skills.

## 0.2.4

### Patch Changes

- 1e4d86e: The npm page links to the repository's issues, where a bug or a change is reported. The release carries npm provenance: the registry shows the commit and the workflow run it was built from.

## 0.2.3

### Patch Changes

- e4402d2: `getDeviceLanguage` takes the first of the device's languages that the app supports, and the fallback
  language only when it supports none of them. It read the first language alone, so an iPhone set to
  French, then German ran an app with en, de and pl in English while iOS showed its native text, such
  as a permission alert, in German.
- c0a287c: The Package skill's description leads with its trigger. The README no longer names the app Grateful Me in its `getDeviceLanguage` example.

## 0.2.2

### Patch Changes

- 2d9b932: The README's Agent skill section runs `pnpm dlx skills@1.10.0 sync -a claude-code -y`, the current `skills sync`, in place of `skills@1.7.4 experimental_sync`.

## 0.2.1

### Patch Changes

- 2a02e71: The README and the agent skill show their examples in the Layers of a Consumer App's `src/` (ADR 0012): the instance lives in `src/localization/i18n.ts`, and the app imports it from `@/localization`. The skill keeps the layout an app already has and never moves its files. No API changes.

## 0.2.0

### Minor Changes

- 52bd560: **Breaking:** the `i18next` peer range moves to 27 and drops 26. An app on i18next 26 moves it with this release. i18next 27 needs Node 22 or later.

  ```diff
  - "i18next": "^26.0.0"
  + "i18next": "^27.0.0"
  ```

## 0.1.2

### Patch Changes

- 064c2e1: The tarball ships an agent skill, `skills/byarcadia-app-i18n/`, and `CHANGELOG.md`. The skill tells
  a Consumer App's coding agent how to set the Package up in an Expo Router app, why the plural rules
  go in before `init`, how the app keeps its own react-i18next, and how to migrate between versions.
  `pnpm dlx skills@1.7.4 experimental_sync` links it into the app's agent skills.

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
