---
"@byarcadia-app/anti-slop": minor
---

**Breaking:** anti-slop runs on oxlint 1.89.0 exactly, the oxlint inside `vite-plus` 1.4.0. A
Consumer App moves its `oxlint`, or its `vite-plus`, with the Tool, in one commit.

```diff
- "oxlint": "1.88.0"
+ "oxlint": "1.89.0"
```
