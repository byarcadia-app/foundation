# Checking bundles

Part of the `byarcadia-app-i18n` skill. Read it to fail the type check when a bundle lacks a key.

## Checking bundles at compile time

`SameKeys<A, B>` is `true` when two bundles hold the same dotted keys, plural suffixes aside, as
each language has its own plural forms. `HasPluralForms<Source, Bundle, Forms>` is `true` when
`Bundle` holds each of `Forms`, a `PluralSuffix` union, for every plural key of `Source`. Both are
`false` otherwise. `Forms` are those of the bundle's language, which
[Plural rules](plurals.md#plural-rules) lists. They are types only: the app asserts them for each
bundle, and a missing key fails its type check.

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
