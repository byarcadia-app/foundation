---
name: byarcadia-app-i18n
description: "@byarcadia-app/i18n: i18next options in the device's language, with the plural rules Hermes lacks installed first. Use when the app adds translations, a language or a plural key; when a plural picks the wrong form on Hermes; when a long word breaks with no hyphen at large text sizes; when it follows the device's language again; or when it bumps @byarcadia-app/i18n to a version with breaking changes."
---

# @byarcadia-app/i18n

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/i18n`. Its Install, Peers, Setup and Errors sections are copied
from that version's README.

## When to reach for it

- The app translates its UI with i18next and react-i18next, into the languages it has bundles for,
  and follows the device's language.
- It counts plurals in a language with more forms than English, such as Polish, on Hermes, which
  ships no `Intl.PluralRules`.
- Its texts hold long words, as German and Polish do, that break with no hyphen at the largest text
  sizes: [Long words](references/soft-hyphens.md#long-words-at-the-largest-text-sizes) holds the
  rule of soft hyphens and its check.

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
   `addPlugin(initReactI18next).init(initOptions())`, once, in that module.
   [Plural rules before init](references/plurals.md#plural-rules-before-init) says why the order holds.
4. Give each language of `resources` a plural rule: the Package's for English, German, Polish,
   French, Spanish or Dutch, and the app's own for another. Give each bundle the plural forms of its
   rule. [Plural rules](references/plurals.md#plural-rules) lists both.
5. Import `@/localization` in the root layout before any module that renders or calls `t`. When the
   app reports errors to Sentry, its Sentry module comes first, and this one second.
6. Keep react-i18next on the default instance, as [The app's react-i18next](references/languages.md#the-apps-react-i18next)
   says.
7. Add the test of the soft hyphens, as
   [Long words](references/soft-hyphens.md#long-words-at-the-largest-text-sizes) shows.
8. Run the app's type check, then the app with the device in each language of `resources`, and in
   one the app lacks, which shows the fallback. In Polish, a count of 2, 5 and 22 picks `_few`,
   `_many` and `_few`. In French and Spanish, a count of 1 000 000 picks `_many`.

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
import { use as addPlugin } from "i18next";
import { initReactI18next } from "react-i18next";

import en from "./en/translation.json";
import pl from "./pl/translation.json";

export const { initOptions, getDeviceLanguage, getDeviceRegion, isSupportedLanguage } = createI18n({
  resources: { en: { translation: en }, pl: { translation: pl } },
  fallbackLanguage: "en",
  pluralRules: { en: englishPluralRule, pl: polishPluralRule },
  getLocales,
});

void addPlugin(initReactI18next).init(initOptions());
```

The rest of the app imports the instance through the folder's entry, so `@/localization` runs the
init:

```ts
// src/localization/index.ts
export { default as i18n } from "i18next";
export { getDeviceLanguage, isSupportedLanguage } from "./i18n";
```

<!-- /README.md#setup -->

## Topic files

- [`references/languages.md`](references/languages.md): open it when the app adds a language, changes the `init` options, follows the device's language again, wires react-i18next or tests its translations.
- [`references/plurals.md`](references/plurals.md): open it when the app adds a plural key or a plural rule, or a plural picks the wrong form.
- [`references/bundle-checks.md`](references/bundle-checks.md): open it when the app checks that its bundles hold the same keys.
- [`references/soft-hyphens.md`](references/soft-hyphens.md): open it when a long word breaks with no hyphen at large text sizes, or a soft hyphen reaches a file or a share.

<!-- README.md#errors -->

## Errors

The Package shows nothing and reports nothing. `createI18n` throws on a language key that is not a
bare, lowercase language code, such as `pl-PL` (see createI18n in `references/languages.md`). TypeScript refuses a
`fallbackLanguage` outside `resources` and a `pluralRules` that leaves a language out.
`softHyphenFaults`, in a test, throws on a listed key that no text of the bundle has: the message
names the key.

<!-- /README.md#errors -->

## Turn errors into messages

Fix the key `createI18n` throws on: it runs at module scope, so the app fails at its first launch
in development, and there is nothing to report. A missing language or key falls back with no error:
a device with no language of `resources` reads as the fallback language, and a key no bundle holds
shows as the key, so typed keys catch it at the type check instead.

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

The README holds no export docs: what a link or a note places there, under an export's name, is in
the Topic file above that covers it.
