---
"@byarcadia-app/anti-slop": minor
---

**Breaking:** the plugin runs on oxlint 1.98.0, the version Vite+ 1.11.1 pins. Its `oxlint` peer and its `@oxlint/plugins` dependency move from 1.93.0 to 1.98.0, so a Consumer App moves `oxlint`, or Vite+, with it.

```diff
- "oxlint": "1.93.0"
+ "oxlint": "1.98.0"
```
