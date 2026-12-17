# @byarcadia-app/i18n

[i18next](https://www.i18next.com) setup for Expo apps. The app declares its bundles once, by
language: `createI18n` builds the options for the app's own `init`, reads the device's language,
and counts plurals on Hermes, which ships no `Intl.PluralRules`.

## Install

```bash
pnpm add @byarcadia-app/i18n i18next react-i18next
pnpm expo install expo-localization
```

## Peers

| peer dependency | version |
| --------------- | ------- |
| `i18next`       | ^27.0.0 |

## Setup

The app installs i18next, react-i18next and expo-localization, and calls `init` once, at its root.
The Package never calls `init` and never imports react-i18next or expo-localization: the app passes
`getLocales` in.

```ts
// src/localization/i18n.ts
import { createI18n, englishPluralRule, polishPluralRule } from "@byarcadia-app/i18n";
import { getLocales } from "expo-localization";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "./en/translation.json";
import pl from "./pl/translation.json";

export const { initOptions, getDeviceLanguage, getDeviceRegion, isSupportedLanguage } = createI18n({
  resources: { en: { translation: en }, pl: { translation: pl } },
  fallbackLanguage: "en",
  pluralRules: { en: englishPluralRule, pl: polishPluralRule },
  getLocales,
});

void i18n.use(initReactI18next).init(initOptions());

export default i18n;
```

The rest of the app imports the instance through the folder's entry, so `@/localization` runs the
init:

```ts
// src/localization/index.ts
export { default } from "./i18n";
```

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

## Plural rules

i18next names plural keys `_one`, `_few`, `_many` and `_other`, and picks one with
`Intl.PluralRules`. Without it, i18next counts 1 as `one` and every
other count as `other`, so Polish never reaches `_few` or `_many`. `createI18n` asks the engine, for
each language of `pluralRules`, which categories it counts. When the engine has no
`Intl.PluralRules`, or names other categories than the rule, `createI18n` replaces
`Intl.PluralRules` with a shim built from the table. An engine that counts each language keeps its
own.

The shim:

- reads a locale by its language, so `pl-PL` counts as `pl`.
- counts a language outside the table as English does.
- counts every ordinal as `other`, so an `_ordinal_` key resolves to its `_ordinal_other` form.
- counts every fraction digit a count shows, where Node's `Intl.PluralRules` rounds to three.

The Package ships two rules. The tests hold them equal to Node's `Intl.PluralRules` over every
integer up to 20 000, whole millions, and fractions of one or two digits:

| rule                | categories                    | counts as it                 |
| ------------------- | ----------------------------- | ---------------------------- |
| `englishPluralRule` | `one`, `other`                | English, and German or Dutch |
| `polishPluralRule`  | `one`, `few`, `many`, `other` | Polish                       |

A `PluralRule` for another language names its categories and picks one from CLDR's operands `i`,
the integer digits, and `v`, how many fraction digits the count shows. The
[CLDR plural rules](https://www.unicode.org/cldr/charts/latest/supplemental/language_plural_rules.html)
give each language's, and Node's `Intl.PluralRules` is the check. Czech, for one:

```ts
import type { PluralRule } from "@byarcadia-app/i18n";

export const czechPluralRule: PluralRule = {
  categories: ["one", "few", "many", "other"],
  select: ({ i, v }) => {
    if (v !== 0) {
      return "many";
    }
    if (i === 1) {
      return "one";
    }
    return i >= 2 && i <= 4 ? "few" : "other";
  },
};
```

## Checking bundles at compile time

`SameKeys<A, B>` is `true` when two bundles hold the same dotted keys, plural suffixes aside, as
each language has its own plural forms. `HasPluralForms<Source, Bundle, Forms>` is `true` when
`Bundle` holds each of `Forms`, a `PluralSuffix` union, for every plural key of `Source`. Both are
`false` otherwise. They are types only: the app asserts them for each bundle, and a missing key
fails its type check.

```ts
// src/localization/bundles.check.ts
import type { HasPluralForms, SameKeys } from "@byarcadia-app/i18n";

import type en from "./en/translation.json";
import type pl from "./pl/translation.json";

type Assert<T extends true> = T;

export type PlHasEnglishKeys = Assert<SameKeys<typeof en, typeof pl>>;
export type PlHasPluralForms = Assert<
  HasPluralForms<typeof en, typeof pl, "one" | "few" | "many" | "other">
>;
```

## Errors

The Package shows nothing and reports nothing. `createI18n` throws on a language key that is not a
bare, lowercase language code, such as `pl-PL` (see [createI18n](#createi18n)). TypeScript refuses a
`fallbackLanguage` outside `resources` and a `pluralRules` that leaves a language out.

## Testing

The Package ships no `./testing` entry. `createI18n` builds the options for the app's own `init`, so
a test passes them to an i18next instance of its own. Its tests hold the plural rules equal to
Node's `Intl.PluralRules`.

## Agent skill

The Package ships its Package skill for the Consumer App's coding agent, `skills/byarcadia-app-i18n/`,
beside `CHANGELOG.md`. It covers the setup in an Expo Router app, the plural rules installed before
`init`, the app's own `react-i18next`, and the migration between versions, for the version
installed. Link it into the app's `.agents/skills/` and `.claude/skills/` once:

```bash
pnpm dlx skills@1.10.0 sync -a claude-code -y
```

The link points into `node_modules`, so each later install of the Package brings its own skill.

## Source

The code comes from Grateful Me at
`7093192f`:
`src/utils/i18n.ts`, `src/utils/get-device-language.ts` and `src/utils/plural-rules.ts`. The tests
hold the plural rules equal to Node's `Intl.PluralRules` over the counts of
`scripts/check-plural-rules.mjs`. Grateful Me keeps its own copy.

## License

MIT
