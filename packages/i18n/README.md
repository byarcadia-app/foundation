# @byarcadia-app/i18n

[i18next](https://www.i18next.com) setup for Expo apps. The app declares its bundles once, by
language: `createI18n` builds the options for the app's own `init`, reads the device's language,
and counts plurals on Hermes, which ships no `Intl.PluralRules`. Its `./testing` entry checks the
soft hyphens of long words in the app's tests.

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

## Exports

| export              | what it does                           | docs                                                                      |
| ------------------- | -------------------------------------- | ------------------------------------------------------------------------- |
| `createI18n`        | Builds the `init` options and helpers. | [Languages](skills/byarcadia-app-i18n/references/languages.md)            |
| `englishPluralRule` | Counts as English does.                | [Plurals](skills/byarcadia-app-i18n/references/plurals.md)                |
| `polishPluralRule`  | Counts as Polish does.                 | [Plurals](skills/byarcadia-app-i18n/references/plurals.md)                |
| `frenchPluralRule`  | Counts as French does.                 | [Plurals](skills/byarcadia-app-i18n/references/plurals.md)                |
| `spanishPluralRule` | Counts as Spanish does.                | [Plurals](skills/byarcadia-app-i18n/references/plurals.md)                |
| `dutchPluralRule`   | Counts as Dutch does.                  | [Plurals](skills/byarcadia-app-i18n/references/plurals.md)                |
| `SameKeys`          | Tells whether two bundles share keys.  | [Checking bundles](skills/byarcadia-app-i18n/references/bundle-checks.md) |
| `HasPluralForms`    | Tells whether plural forms are whole.  | [Checking bundles](skills/byarcadia-app-i18n/references/bundle-checks.md) |
| `softHyphenFaults`  | Names the words that break the rule.   | [Soft hyphens](skills/byarcadia-app-i18n/references/soft-hyphens.md)      |

## Errors

The Package shows nothing and reports nothing. `createI18n` throws on a language key that is not a
bare, lowercase language code, such as `pl-PL` (see createI18n in `references/languages.md`). TypeScript refuses a
`fallbackLanguage` outside `resources` and a `pluralRules` that leaves a language out.
`softHyphenFaults`, in a test, throws on a listed key that no text of the bundle has: the message
names the key.

## Testing

The `./testing` entry holds `softHyphenFaults`, which names each long word with no soft hyphen and
each soft hyphen in an exported text, as
[Long words](skills/byarcadia-app-i18n/references/soft-hyphens.md#long-words-at-the-largest-text-sizes)
shows. It fakes nothing: a test of the translations passes the `init` options to an i18next instance
of its own, as [Testing](skills/byarcadia-app-i18n/references/languages.md#testing) says.

## Agent skill

The Package ships its Package skill for the Consumer App's coding agent, `skills/byarcadia-app-i18n/`,
beside `CHANGELOG.md`. It covers the setup in an Expo Router app, the docs of each export, the plural rules installed before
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
`scripts/check-plural-rules.mjs`. Grateful Me keeps its own copy. The French, Spanish and Dutch
rules and `softHyphenFaults` are written here.

## License

MIT
