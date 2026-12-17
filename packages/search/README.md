# @byarcadia-app/search

Text search for Expo apps that holds accented text: `foldForSearch` folds text so "lodz" finds
"Łódź" and "strasse" finds "Straße", `matchRanges` says where a folded query sits in the text a person
wrote, so the app can mark it, and `excerptAround` shifts a long text so the first hit is near its
top. `letterOf` and `sectionsByLetter` group an ordered list under the folded first letter of a name.
The app passes strings in and gets strings, index ranges and sections back. The Package is plain
JavaScript, with no vendor SDK behind it.

## Install

```bash
pnpm add @byarcadia-app/search
```

## Peers

The Package has no peer and no dependency. It calls `String.prototype.normalize`, an ES2015 built-in
([Hermes' features](https://github.com/facebook/hermes/blob/static_h/doc/Features.md)), and the
Unicode property escape `\p{M}`
([Hermes' RegExp notes](https://github.com/facebook/hermes/blob/static_h/doc/RegExp.md#supported-syntax)).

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

## excerptAround

`excerptAround(value, needle, lead)` returns `value` shifted so the first hit of the folded `needle`
sits about `lead` characters from the top, with `…` standing for what was cut. It moves the window
and does not shorten the text: a line clamp on the text still decides where it ends.

- It returns `value` unchanged when `needle` is empty, has no hit, or its first hit starts within
  `lead` characters of the top.
- The excerpt opens on the first word after the cut, never past the hit.
- With no space between the cut and the hit, it cuts exactly `lead` characters before the hit.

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

## Errors

The Package throws nothing, reports nothing and shows nothing. A function given an empty string, or
a string with nothing to fold, returns a value as for any other string.

## Testing

The Package has no `./testing` entry: it calls no native module, so a test calls each function as
any other. Its own tests hold Grateful Me's expected values, typed by hand.

## Agent skill

The Package ships its Package skill for the Consumer App's coding agent,
`skills/byarcadia-app-search/`, beside `CHANGELOG.md`. It covers the setup in an Expo Router app,
which function a search needs, and the migration between versions, for the version installed. Link
it into the app's `.agents/skills/` and `.claude/skills/` once:

```bash
pnpm dlx skills@1.10.0 sync -a claude-code -y
```

The link points into `node_modules`, so each later install of the Package brings its own skill.

## Source

The code comes from Grateful Me at
`2776e74`:
`src/utils/search-text.ts`, with the tests from `scripts/check-search-fold.mjs`. Grateful Me keeps
its own copy.

## License

MIT
