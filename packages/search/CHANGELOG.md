# @byarcadia-app/search

## 0.1.0

### Minor Changes

- 5af5d7c: First release. `foldForSearch` folds accents, case and letters such as `ł`, `ß` and `æ`, so "lodz" finds "Łódź". `matchRanges` returns where a folded query sits in the text a person wrote, as indexes into the source. `excerptAround` shifts a long text so the first hit opens it. The Package ships an agent skill for Consumer Apps.
