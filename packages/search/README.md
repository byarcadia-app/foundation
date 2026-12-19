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

## Exports

| export             | what it does                       | docs                                                                         |
| ------------------ | ---------------------------------- | ---------------------------------------------------------------------------- |
| `foldForSearch`    | Folds text for a comparison.       | [Folding text](skills/byarcadia-app-search/references/folding.md)            |
| `matchRanges`      | Says where a query sits in a text. | [Marking hits](skills/byarcadia-app-search/references/marking-hits.md)       |
| `excerptAround`    | Shifts a text to its first hit.    | [Marking hits](skills/byarcadia-app-search/references/marking-hits.md)       |
| `letterOf`         | Gives a text's first letter.       | [Letter sections](skills/byarcadia-app-search/references/letter-sections.md) |
| `sectionsByLetter` | Splits items into letter sections. | [Letter sections](skills/byarcadia-app-search/references/letter-sections.md) |

## Errors

The Package throws nothing, reports nothing and shows nothing. A function given an empty string, or
a string with nothing to fold, returns a value as for any other string.

## Testing

The Package has no `./testing` entry: it calls no native module, so a test calls each function as
any other, as [Testing](skills/byarcadia-app-search/references/folding.md#testing) says.

## Agent skill

The Package ships its Package skill for the Consumer App's coding agent,
`skills/byarcadia-app-search/`, beside `CHANGELOG.md`. It covers the setup in an Expo Router app, the docs of each export,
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
