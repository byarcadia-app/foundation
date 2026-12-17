---
name: byarcadia-app-i18n
description: "@byarcadia-app/i18n: i18next options in the device's language, with the plural rules Hermes lacks installed first. Use when the app adds translations, a language or a plural key; when a plural picks the wrong form on Hermes; when it follows the device's language again; or when it bumps @byarcadia-app/i18n to a version with breaking changes."
---

# @byarcadia-app/i18n

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/i18n`. Its README sections below are copied from that version's
README.

## When to reach for it

- The app translates its UI with i18next and react-i18next, into the languages it has bundles for,
  and follows the device's language.
- It counts plurals in a language with more forms than English, such as Polish, on Hermes, which
  ships no `Intl.PluralRules`.

Call i18next and react-i18next directly for everything after `init`: `t`, `useTranslation`,
`Trans`, `changeLanguage`, `addResourceBundle`, and any option `initOptions()` leaves unset. The app
owns both, so every call stays in reach.

## Set it up in an Expo Router app

Take these steps in order; the Setup section below holds the code they put in the app.

The paths below follow the layered `src/` of
[ADR 0012](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0012-consumer-apps-lay-out-src-in-layers.md).
An app with a layout of its own keeps it: put each file where the app keeps that kind of file, and
never move one the app has.

1. Read the app first:
   - the root layout, `src/app/_layout.tsx` or `app/_layout.tsx`, and its imports in order;
   - `package.json`, for `@byarcadia-app/i18n`, `i18next`, `react-i18next` and
     `expo-localization`;
   - each `init` call and its options, and each `I18nextProvider`;
   - the bundles, such as `src/localization/<language>/translation.json`, and a `CustomTypeOptions`
     declaration on `i18next`.
2. Install with pnpm, as the Install section below shows. `expo-localization` is a native module, so
   the development build needs a rebuild before it runs.
3. Create `src/localization/i18n.ts` as the Setup does: `createI18n` first, then
   `i18n.use(initReactI18next).init(initOptions())`, once, in that module.
   [Plural rules before init](#plural-rules-before-init) says why the order holds.
4. Give each language of `resources` a plural rule: `englishPluralRule`, `polishPluralRule`, or the
   app's own, as the Plural rules section below shows.
5. Import `@/localization` in the root layout before any module that renders or calls `t`. When the
   app reports errors to Sentry, its Sentry module comes first, and this one second.
6. Keep react-i18next on the default instance, as [The app's react-i18next](#the-apps-react-i18next)
   says.
7. Run the app's type check, then the app with the device in each language of `resources`, and in
   one the app lacks, which shows the fallback. In Polish, a count of 2, 5 and 22 picks `_few`,
   `_many` and `_few`.

<!-- README.md#install -->

## Install

```bash
pnpm add @byarcadia-app/i18n i18next react-i18next
pnpm expo install expo-localization
```

<!-- /README.md#install -->

<!-- README.md#peers -->

## Peers

| peer dependency | version |
| --------------- | ------- |
| `i18next`       | ^27.0.0 |

<!-- /README.md#peers -->

<!-- README.md#setup -->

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

<!-- /README.md#setup -->

<!-- README.md#createi18n -->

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

<!-- /README.md#createi18n -->

<!-- README.md#the-init-options -->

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

<!-- /README.md#the-init-options -->

<!-- README.md#plural-rules -->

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

<!-- /README.md#plural-rules -->

<!-- README.md#checking-bundles-at-compile-time -->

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

<!-- /README.md#checking-bundles-at-compile-time -->

## Plural rules before init

i18next builds a language's plural rule the first time it counts in that language, and keeps it,
so the rules are in place before `init` runs:

- The app calls `createI18n` and then `init` in one module, as the Setup does, and calls `init`
  nowhere else.
- On Hermes the shim replaces `Intl.PluralRules` for the whole app, not for i18next alone: any other
  code that counts with it counts by the same table.
- A plural key carries each category its language's rule names: Polish needs `_one`, `_few`,
  `_many` and `_other`, the last for a fraction.

## The app's react-i18next

react-i18next is the app's, and the Package never imports it:

- `useTranslation` reads the instance that `i18n.use(initReactI18next)` passed to react-i18next,
  unless an `I18nextProvider` above it passes another. In the Setup that is the default instance,
  `import i18n from "i18next"`, so the app needs no provider.
- Typed keys are the app's too: a `CustomTypeOptions` declaration on `i18next`, such as the one
  `i18next-cli types` writes, makes `t` refuse a key the bundles lack.
- `useTranslation` renders its component again on `languageChanged`, so a component that builds
  another Package's copy from `t`, such as `@byarcadia-app/payments`' `translations`, follows the
  language.
- To follow the device again, after a data wipe for one, call
  `i18n.changeLanguage(getDeviceLanguage())`.

## Turn errors into messages

The Package throws one error, at setup. A missing language or key falls back, with no error:

- `createI18n` throws on a key of `resources` such as `pl-PL` or `PL`. It runs at module scope, so
  the app fails at its first launch in development. Fix the key; there is nothing to report.
- `getDeviceLanguage()` skips a device language outside `resources` and takes the next one, as iOS
  does for native text such as a permission alert. A device with none of them reads as the fallback
  language, with no error.
- A key a bundle lacks reads from the fallback language's bundle. A key no bundle holds shows as
  the key, so typed keys catch it at the type check instead.

The messages the app shows for its errors are its own, and live in these bundles: show a key read
with `t`, never an error's `message`.

## Migrate between versions

The changelog is the migration guide, and it ships in the Package:
`node_modules/@byarcadia-app/i18n/CHANGELOG.md`.

1. Note the version the app has, from its `package.json` and lockfile.
2. Install the target version: `pnpm add @byarcadia-app/i18n@<version>`. While the Package is 0.x,
   each minor may break, and a caret range stays within one minor.
3. Read every changelog entry above the version the app had. Each one that opens with
   **Breaking:** shows its change as a diff, before and after: apply each one to the app.
4. An export marked `@deprecated` names its replacement in its doc comment, and goes away in a
   later minor. Replace each use; `typescript/no-deprecated` in the app's lint lists them.
5. A version that changes a plural rule changes which form a count picks in that language: check
   the plural keys of its bundle.
6. Run the app's type check and tests, then the app in each language.
