---
name: byarcadia-app-search
description: "@byarcadia-app/search: text folding for search, match marking and snippets, so 'lodz' finds 'Łódź'. Use when the app filters or searches text the user wrote, highlights a query in a result, shows a snippet around a hit, replaces a toLowerCase or localeCompare comparison, or bumps @byarcadia-app/search to a version with breaking changes."
---

# @byarcadia-app/search

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/search`. Its Install, Peers, Setup and Errors sections are copied
from that version's README.

## When to reach for it

- A search box over text the user wrote, in any language with accents: Polish, German, French,
  Spanish, Portuguese or Scandinavian.
- A result that marks the characters the query matched.
- A clamped text, such as a card, that shows a long entry from the first hit.
- An ordered list, such as contacts or countries, grouped under its first letter, `Łódź` under `L`.

A list filtered on a server, or on a database's own full-text index, folds there: the Package folds
on the device only. Ranking, fuzzy matching and typo tolerance are out of the Package's reach.

## Set it up in an Expo Router app

The Package needs no provider and no native code. Take these steps in order; the Setup section below
holds the code they put in the app.

The paths below follow the layered `src/` of
[ADR 0012](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0012-consumer-apps-lay-out-src-in-layers.md).
An app with a layout of its own keeps it: put each file where the app keeps that kind of file, and
never move one the app has.

1. Read the app first:
   - `package.json`, for `@byarcadia-app/search`;
   - each place the app compares text for a search: `toLowerCase()`, `toLocaleLowerCase()`,
     `localeCompare`, `includes`, `normalize("NFD")` and a regex that strips accents;
   - each place the app marks a hit or cuts a snippet.
2. Install with pnpm, as the Install section below shows.
3. Replace each hand-written comparison with `foldForSearch` on both sides. Fold the query once per
   keystroke and each row once, when the data loads.
4. Mark a hit with `matchRanges(text, foldedQuery)` and cut a snippet with
   `excerptAround(text, foldedQuery, lead)`. Both take the folded query.
   Group an ordered list under its first letters with `sectionsByLetter(items, getName)`.
5. Run the app's type check and tests, then the app. Search for a word with `ł`, one with `ß` and
   one with a combining accent.

<!-- README.md#install -->

## Install

```bash
pnpm add @byarcadia-app/search
```

<!-- /README.md#install -->

<!-- README.md#peers -->

## Peers

The Package has no peer and no dependency. It calls `String.prototype.normalize`, an ES2015 built-in
([Hermes' features](https://github.com/facebook/hermes/blob/static_h/doc/Features.md)), and the
Unicode property escape `\p{M}`
([Hermes' RegExp notes](https://github.com/facebook/hermes/blob/static_h/doc/RegExp.md#supported-syntax)).

<!-- /README.md#peers -->

<!-- README.md#setup -->

## Setup

The Package needs no setup: it holds no state and calls no native module. The app folds the query
once, folds each row it compares against, and passes the folded query to `matchRanges` to mark the
row:

```tsx
// src/modules/search/search-result.tsx
import { foldForSearch, matchRanges } from "@byarcadia-app/search";
import { Text } from "react-native";

export function SearchResult({ text, query }: { text: string; query: string }) {
  const ranges = matchRanges(text, foldForSearch(query));
  const parts: { text: string; hit: boolean }[] = [];
  let from = 0;

  for (const { start, end } of ranges) {
    parts.push(
      { text: text.slice(from, start), hit: false },
      { text: text.slice(start, end), hit: true },
    );
    from = end;
  }
  parts.push({ text: text.slice(from), hit: false });

  return (
    <Text>
      {parts.map((part, index) => (
        <Text key={index} className={part.hit ? "font-bold" : undefined}>
          {part.text}
        </Text>
      ))}
    </Text>
  );
}
```

<!-- /README.md#setup -->

## Topic files

- [`references/folding.md`](references/folding.md): open it when the app filters or compares text, or tests code that does.
- [`references/marking-hits.md`](references/marking-hits.md): open it when the app highlights a query in a result or shows a snippet around a hit.
- [`references/letter-sections.md`](references/letter-sections.md): open it when the app groups a list under letters.

<!-- README.md#errors -->

## Errors

The Package throws nothing, reports nothing and shows nothing. A function given an empty string, or
a string with nothing to fold, returns a value as for any other string.

<!-- /README.md#errors -->

## Migrate between versions

The changelog is the migration guide, and it ships in the Package:
`node_modules/@byarcadia-app/search/CHANGELOG.md`.

1. Note the version the app has, from its `package.json` and lockfile.
2. Install the target version: `pnpm add @byarcadia-app/search@<version>`. While the Package is 0.x,
   each minor may break, and a caret range stays within one minor.
3. Read every changelog entry above the version the app had. Each one that opens with
   **Breaking:** shows its change as a diff, before and after: apply each one to the app.
4. An export marked `@deprecated` names its replacement in its doc comment, and goes away in a
   later minor. Replace each use; `typescript/no-deprecated` in the app's lint lists them.
5. Run the app's type check and tests, then the app.

The README holds no export docs: what a link or a note places there, under an export's name, is in
the Topic file above that covers it.
