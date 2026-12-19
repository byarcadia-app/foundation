# Marking hits

Part of the `byarcadia-app-search` skill. Read it to mark a query in a result or to show a snippet around it.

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
