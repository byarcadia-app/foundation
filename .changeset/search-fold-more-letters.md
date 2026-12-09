---
"@byarcadia-app/search": patch
---

`foldForSearch` folds `ı` to `i`, `ð` to `d`, `þ` to `th`, `ħ` to `h` and `ə` to `e`, and the
typographic apostrophes `‘`, `’`, `ʻ`, `ʼ` and `ʿ` to `'`. A search for `diyarbakir`, `thorlakshofn`
or `n'djamena` finds `Diyarbakır`, `Þorlákshöfn` and `N’Djamena`, also when iOS smart punctuation
types `’` into the query. `matchRanges` marks the source's characters, `Þ` whole for `th`.
