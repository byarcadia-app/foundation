# Plurals

Part of the `byarcadia-app-i18n` skill. Read it to add a plural key or a language's plural rule.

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

The Package ships five rules. The tests hold them equal to Node's `Intl.PluralRules` over every
integer up to 20 000, whole millions, and fractions of one or two digits. A bundle holds, for each
plural key, the forms of its language's rule:

| rule                | language        | forms a bundle needs              | counts that take `_one`        |
| ------------------- | --------------- | --------------------------------- | ------------------------------ |
| `englishPluralRule` | English, German | `_one`, `_other`                  | 1                              |
| `polishPluralRule`  | Polish          | `_one`, `_few`, `_many`, `_other` | 1                              |
| `frenchPluralRule`  | French          | `_one`, `_many`, `_other`         | 0, 1 and each fraction under 2 |
| `spanishPluralRule` | Spanish         | `_one`, `_many`, `_other`         | 1                              |
| `dutchPluralRule`   | Dutch           | `_one`, `_other`                  | 1                              |

In French and Spanish, `_many` is for a whole number of millions, such as 1 000 000, which takes
"de" before its noun: "1 000 000 de jours", "1 000 000 de días". A bundle without `_many` reads its
own `_other` there, with no "de".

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

## Plural rules before init

i18next builds a language's plural rule the first time it counts in that language, and keeps it,
so the rules are in place before `init` runs:

- The app calls `createI18n` and then `init` in one module, as the Setup does, and calls `init`
  nowhere else.
- On Hermes the shim replaces `Intl.PluralRules` for the whole app, not for i18next alone: any other
  code that counts with it counts by the same table.
- A plural key carries each category its language's rule names, as the table of
  [Plural rules](#plural-rules) lists. In Polish, `_other` is for a fraction.
