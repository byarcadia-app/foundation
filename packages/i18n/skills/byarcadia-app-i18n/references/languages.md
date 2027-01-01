# Languages

Part of the `byarcadia-app-i18n` skill. Read it to declare the app's bundles and languages and to follow the device's language.

## createI18n

`createI18n(config)` returns an `I18n`, typed by the languages of the resources:

| field              | type                                 |                                                             |
| ------------------ | ------------------------------------ | ----------------------------------------------------------- |
| `resources`        | `Record<language, ResourceLanguage>` | the bundles, by language, each a set of namespaces          |
| `fallbackLanguage` | a language of `resources`            | the language of an unsupported device, and of a missing key |
| `pluralRules`      | `Record<language, PluralRule>`       | how each language counts, where the engine cannot           |
| `getLocales`       | `() => readonly DeviceLocale[]`      | the device's locales: `getLocales` from expo-localization   |

- A key of `resources` is a supported language, so no language is supported without its bundle.
- A key is a bare, lowercase language code, such as `pl`. The device reports `pl` for `pl-PL`, so
  `pl-PL` or `PL` would never match: `createI18n` throws on one.
- TypeScript refuses a `fallbackLanguage` outside `resources` and a `pluralRules` that leaves a
  language out.
- `createI18n` installs the plural rules before it returns, so the app calls it before `init`.

It returns:

| function                    | what it does                                                          |
| --------------------------- | --------------------------------------------------------------------- |
| `initOptions()`             | the options for the app's `init`, in the device's language            |
| `getDeviceLanguage()`       | the first device language the app supports, the fallback otherwise    |
| `getDeviceRegion()`         | the region code of the first device locale, such as `"PL"`, or `null` |
| `isSupportedLanguage(code)` | narrows a code, such as `i18n.language`, to a language of `resources` |

## The init options

`initOptions()` holds:

| option                      | value                                                           |
| --------------------------- | --------------------------------------------------------------- |
| `resources`                 | the app's resources                                             |
| `lng`                       | `getDeviceLanguage()`                                           |
| `fallbackLng`               | the fallback language, which also fills a key a bundle lacks    |
| `interpolation.escapeValue` | `false`: React escapes, and escaping twice shows `'` as `&#39;` |

- Each call returns a new object, because `init` rewrites the options it is given. `resources` is
  the app's own object: i18next keeps it as its store, and `addResourceBundle` writes into it.
- The app adds its own options by spreading: `init({ ...initOptions(), debug: __DEV__ })`.
- `getDeviceLanguage()` calls `getLocales` each time, so `i18n.changeLanguage(getDeviceLanguage())`
  applies what the device reports at that moment, such as after the app wipes its data.

## The app's react-i18next

react-i18next is the app's, and the Package never imports it:

- `useTranslation` reads the instance that `use(initReactI18next)` passed to react-i18next, unless an
  `I18nextProvider` above it passes another. In the Setup that is i18next's default instance, which
  `@/localization` exports as `i18n`, so the app needs no provider.
- Typed keys are the app's too: a `CustomTypeOptions` declaration on `i18next`, such as the one
  `i18next-cli types` writes, makes `t` refuse a key the bundles lack.
- `useTranslation` renders its component again on `languageChanged`, so a component that builds
  another Package's copy from `t`, such as `@byarcadia-app/payments`' `translations`, follows the
  language.
- To follow the device again, after a data wipe for one, call
  `i18n.changeLanguage(getDeviceLanguage())`.

## Testing

The Package fakes nothing for a test. `createI18n` builds the options for the app's own `init`, so
a test passes them to an i18next instance of its own. Its tests hold the plural rules equal to
Node's `Intl.PluralRules`.
