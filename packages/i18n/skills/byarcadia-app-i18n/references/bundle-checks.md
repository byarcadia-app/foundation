# Checking bundles

Part of the `byarcadia-app-i18n` skill. Read it to fail the type check when a bundle lacks a key, or
the tests when a long word has no soft hyphen, or an exported text has one.

- [Checking bundles at compile time](#checking-bundles-at-compile-time)
- [Long words at the largest text sizes](#long-words-at-the-largest-text-sizes)
- [softHyphenFaults](#softhyphenfaults)
- [Where the limit comes from](#where-the-limit-comes-from)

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

## Long words at the largest text sizes

At the largest text sizes iOS breaks a word wider than its line wherever the line ends, with no
hyphen. The rule:

- A word too long for a line holds a soft hyphen, `\u00ad`, where it may break, as in
  `"Nutzungs\u00adbedingungen"`. Write it as that escape in the JSON, so that a reader sees it.
- A text that is printed, exported, shared or saved holds none: a search and another program read it
  as a character.
- A single word that must stay whole, such as a tab's, shrinks instead, as `Text` does with
  `numberOfLines={1}` and `adjustsFontSizeToFit`.

The app holds its bundles to the rule in a test:

```ts
// src/localization/soft-hyphens.test.ts
import { softHyphenFaults } from "@byarcadia-app/i18n/testing";
import { describe, expect, it } from "vitest";

import de from "./de/translation.json";
import en from "./en/translation.json";
import pl from "./pl/translation.json";

describe.each([
  ["de", de],
  ["en", en],
  ["pl", pl],
])("the long words in %s", (_, bundle) => {
  it("take a soft hyphen on the screen, and none where they leave it", () => {
    expect(softHyphenFaults(bundle, { offScreen: ["export"], whole: ["tabs"] })).toEqual([]);
  });
});
```

For the first run, list under `offScreen` every key whose text the app prints, writes to a file,
hands to the share sheet or stores, then add the soft hyphens the failure names.

## softHyphenFaults

`softHyphenFaults(bundle, options)`, from `@byarcadia-app/i18n/testing`, takes one namespace of one
language, such as a `translation.json`, and returns a `SoftHyphenFault[]`, empty when the bundle
keeps the rule. An app with several namespaces calls it for each.

| option      | type                |                                                                   |
| ----------- | ------------------- | ----------------------------------------------------------------- |
| `offScreen` | `readonly string[]` | the keys of the texts that leave the screen; `[]` when none does  |
| `whole`     | `readonly string[]` | the keys whose words stay whole and shrink; none by default       |
| `longest`   | `number`            | the most letters a word runs without a soft hyphen; 11 by default |

- A key is dotted, as `t` takes it, without its namespace. It covers the keys under it and its
  plural forms: `"export"` covers `export.title` and `export.rows_other`.
- It throws on a listed key that no text of the bundle has, so a renamed key does not leave its list
  checking nothing.

A fault holds the `key`, the `word`, with each soft hyphen spelled out as `\u00ad`, and `fault`:

| `fault`         | the word                                                                     |
| --------------- | ---------------------------------------------------------------------------- |
| `"long-word"`   | is on the screen, and a stretch of it between soft hyphens is over the limit |
| `"soft-hyphen"` | holds a soft hyphen, in a text of `offScreen`                                |

- A word is a run of letters, so a compound splits at its hyphen.
- `{{value}}`, `$t(key)` and the tags of `Trans` are read past. What `t` fills in is not checked.
- A word the app leaves whole wherever it stands, such as a name, is dropped from the result:
  `softHyphenFaults(de, options).filter(({ word }) => word !== "Donaudampfschiff")`.

## Where the limit comes from

At the largest setting React Native draws text 3.571 times its size, so 17-point body text is 61
points. A line of a 375-point iPhone with 16-point margins is 343 points. Measured on that line with
the system font, over the German and Polish words of real apps:

| letters | words wider than the line |
| ------- | ------------------------- |
| up to 9 | none                      |
| 10      | 1 in 100                  |
| 11      | 1 in 11                   |
| 12      | 1 in 2                    |

So a word over 11 letters needs a soft hyphen. A card or a row is narrower, and a title or bold text
is wider: an app whose long words sit there passes a lower `longest`. The check does not know where
a text is drawn: it names some words that fit their line, and passes some shorter ones a narrow
place breaks. Look at the screens at the largest size, too: a soft hyphen says where a word may
break, and the text engine chooses.
