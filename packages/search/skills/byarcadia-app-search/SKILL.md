---
name: byarcadia-app-search
description: "@byarcadia-app/search: text folding for search, match marking and snippets, so 'lodz' finds 'Łódź'. Use when the app filters or searches text the user wrote, highlights a query in a result, shows a snippet around a hit, replaces a toLowerCase or localeCompare comparison, or bumps @byarcadia-app/search to a version with breaking changes."
---

# @byarcadia-app/search

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/search`. Its README sections below are copied from that version's
README.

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

<!-- README.md#foldforsearch -->

## foldForSearch

`foldForSearch(value)` returns `value` folded for a comparison: decomposed, stripped of combining
marks, with the letters decomposition leaves alone and the typographic apostrophes folded by hand,
and lower-cased. Fold both sides of a comparison.

| character           | folds to |
| ------------------- | -------- |
| `ł` `Ł`             | `l`      |
| `ß` `ẞ`             | `ss`     |
| `œ` `Œ`             | `oe`     |
| `æ` `Æ`             | `ae`     |
| `ø` `Ø`             | `o`      |
| `đ` `Đ` `ð` `Ð`     | `d`      |
| `þ` `Þ`             | `th`     |
| `ı`                 | `i`      |
| `ħ` `Ħ`             | `h`      |
| `ə` `Ə`             | `e`      |
| `‘` `’` `ʻ` `ʼ` `ʿ` | `'`      |
| any accent mark     | removed  |

- A composed `ó` and a decomposed `o` plus U+0301 fold the same.
- iOS writes `’` for an apostrophe when smart punctuation is on, so `N’Djamena` and `n'djamena`
  fold the same.
- The folded text is not always as long as the source: `ß` becomes `ss`. An index into the folded
  text is not one into the source. Ask `matchRanges` for the source's.
- Folding runs three passes over the whole string, never a loop over characters, so it is cheap
  enough for every row of a list. Fold the search index when the data loads, not on each keystroke.

<!-- /README.md#foldforsearch -->

<!-- README.md#matchranges -->

## matchRanges

`matchRanges(value, needle)` returns `{ start, end }[]`: where the folded `needle` sits in the
unfolded `value`, as indexes into `value`, so the app marks the characters a person wrote.

- `needle` arrives already folded, with `foldForSearch`. An unfolded needle with a capital or an
  accent finds nothing.
- An empty `needle` and a `needle` with no hit return `[]`.
- Hits are consecutive and never overlap: `aa` in `aaa` is one hit.
- A needle that ends inside one source character covers it whole: `stras` in `Straße` marks
  `Straß`, never half of `ß`.
- An emoji is two UTF-16 units and a range covers both. A combining mark after a hit's last base
  letter belongs to the hit.
- The function folds `value` character by character to keep the map back to the source, which costs
  more than `foldForSearch`. Call it for the rows on screen, never for every row of a long list.

<!-- /README.md#matchranges -->

<!-- README.md#excerptaround -->

## excerptAround

`excerptAround(value, needle, lead)` returns `value` shifted so the first hit of the folded `needle`
sits about `lead` characters from the top, with `…` standing for what was cut. It moves the window
and does not shorten the text: a line clamp on the text still decides where it ends.

- It returns `value` unchanged when `needle` is empty, has no hit, or its first hit starts within
  `lead` characters of the top.
- The excerpt opens on the first word after the cut, never past the hit.
- With no space between the cut and the hit, it cuts exactly `lead` characters before the hit.

<!-- /README.md#excerptaround -->

<!-- README.md#letterof-and-sectionsbyletter -->

## letterOf and sectionsByLetter

`letterOf(text)` returns the folded first letter of `text` in upper case, so `Łódź` is `L`, and `#`
when that first character is not a letter: a digit, a symbol, a space or an empty text.

`sectionsByLetter(items, letter)` splits `items` into `LetterSection<T>[]`, one `{ letter, items }`
per letter, where `letter(item)` returns the text whose first letter files the item.

- It never sorts: pass `items` already in order. Sections come in the order each letter first
  appears, and so do the items inside one.
- `ß` folds to `ss`, so `Straße` files under `S`. A letter outside Latin, such as `Ж`, files under
  itself.

```ts
sectionsByLetter(["Ala", "Łódź", "Adam", "9 lives"], (name) => name);
// [{ letter: "A", items: ["Ala", "Adam"] }, { letter: "L", items: ["Łódź"] }, { letter: "#", items: ["9 lives"] }]
```

<!-- /README.md#letterof-and-sectionsbyletter -->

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
