# @byarcadia-app/search

## 0.3.1

### Patch Changes

- f0a8188: Each export is documented in a Topic file of the Package skill, under
  `skills/byarcadia-app-search/references/`. The README holds no export docs: it is the entry page, and
  its Exports table links each export to its Topic file.

## 0.3.0

### Minor Changes

- 88bc324: **Breaking:** `LetterSection<T>` holds its rows in `data`, not `items`, so `sectionsByLetter` output is a React Native `SectionList` section as it stands.

  ```diff
  - section.items
  + section.data
  ```

## 0.2.0

### Minor Changes

- 036d912: `letterOf` and `sectionsByLetter` group an ordered list under the folded first letter of a name, so
  `Łódź` files under `L` and anything that is not a letter under `#`. The `LetterSection<T>` type
  describes a section.

  ```ts
  sectionsByLetter(names, (name) => name); // [{ letter: "A", items: [...] }, ...]
  ```

## 0.1.4

### Patch Changes

- 1e4d86e: The npm page links to the repository's issues, where a bug or a change is reported. The release carries npm provenance: the registry shows the commit and the workflow run it was built from.

## 0.1.3

### Patch Changes

- c0a287c: The Package skill's description leads with its trigger. The highlight example styles with Uniwind's `className` in place of an inline `style`, and its performance note names no journal.
- eb173fb: `foldForSearch` folds `ı` to `i`, `ð` to `d`, `þ` to `th`, `ħ` to `h` and `ə` to `e`, and the
  typographic apostrophes `‘`, `’`, `ʻ`, `ʼ` and `ʿ` to `'`. A search for `diyarbakir`, `thorlakshofn`
  or `n'djamena` finds `Diyarbakır`, `Þorlákshöfn` and `N’Djamena`, also when iOS smart punctuation
  types `’` into the query. `matchRanges` marks the source's characters, `Þ` whole for `th`.

## 0.1.2

### Patch Changes

- 2d9b932: The README's Agent skill section runs `pnpm dlx skills@1.10.0 sync -a claude-code -y`, the current `skills sync`, in place of `skills@1.7.4 experimental_sync`.

## 0.1.1

### Patch Changes

- 2a02e71: The README and the agent skill show their examples in the Layers of a Consumer App's `src/` (ADR 0012): the search result component lives in the module that owns it, `src/modules/search/`. The skill keeps the layout an app already has and never moves its files. No API changes.

## 0.1.0

### Minor Changes

- 5af5d7c: First release. `foldForSearch` folds accents, case and letters such as `ł`, `ß` and `æ`, so "lodz" finds "Łódź". `matchRanges` returns where a folded query sits in the text a person wrote, as indexes into the source. `excerptAround` shifts a long text so the first hit opens it. The Package ships an agent skill for Consumer Apps.
