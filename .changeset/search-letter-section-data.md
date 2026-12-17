---
"@byarcadia-app/search": minor
---

**Breaking:** `LetterSection<T>` holds its rows in `data`, not `items`, so `sectionsByLetter` output is a React Native `SectionList` section as it stands.

```diff
- section.items
+ section.data
```
