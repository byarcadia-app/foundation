---
"@byarcadia-app/oxlint-config": minor
---

**Breaking:** the preset's types come from oxlint 1.91.0, the version Vite+ 1.5.0 pins. Its `oxlint` peer moves from 1.89.0 to 1.91.0, so a Consumer App moves `oxlint`, or Vite+, with it.

```diff
- "oxlint": "1.89.0"
+ "oxlint": "1.91.0"
```

On oxlint 1.91 the preset's `correctness` category holds `typescript/no-unsafe-enum-assignment`, which reports a plain value assigned or cast to an enum type. `react/immutability` reports a `let` that an effect's cleanup reassigns when the effect also reads a ref; a field the cleanup flips passes.
