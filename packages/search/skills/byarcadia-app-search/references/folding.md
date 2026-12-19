# Folding text

Part of the `byarcadia-app-search` skill. Read it to compare two texts for a search.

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

## Testing

The Package has no `./testing` entry: it calls no native module, so a test calls each function as
any other. Its own tests hold Grateful Me's expected values, typed by hand.
