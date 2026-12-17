---
"@byarcadia-app/search": minor
---

`letterOf` and `sectionsByLetter` group an ordered list under the folded first letter of a name, so
`Łódź` files under `L` and anything that is not a letter under `#`. The `LetterSection<T>` type
describes a section.

```ts
sectionsByLetter(names, (name) => name); // [{ letter: "A", items: [...] }, ...]
```
