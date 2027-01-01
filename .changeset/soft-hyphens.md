---
"@byarcadia-app/i18n": minor
---

An app holds the soft hyphens of its long words in a test. `softHyphenFaults`, from the new `@byarcadia-app/i18n/testing` entry, names each word of a bundle over eleven letters, or `longest`, that holds no soft hyphen where it may break, and each soft hyphen in the keys the app lists under `offScreen`, whose texts are printed, exported, shared or saved. A soft hyphen in a text that an exported one nests with `$t(key)` counts too. A key under `whole` keeps its words whole. Nothing breaks.

```ts
expect(softHyphenFaults(de, { offScreen: ["export"], whole: ["tabs"] })).toEqual([]);
```

"Long words at the largest text sizes" in `references/soft-hyphens.md` of the Package skill holds the rule and where the limit comes from.
