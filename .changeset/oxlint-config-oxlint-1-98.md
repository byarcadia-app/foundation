---
"@byarcadia-app/oxlint-config": minor
---

**Breaking:** the preset's types come from oxlint 1.98.0, the version Vite+ 1.11.1 pins. Its `oxlint` peer moves from 1.93.0 to 1.98.0, so a Consumer App moves `oxlint`, or Vite+, with it. An app that lints with `oxlint-tsgolint` moves it to 7.0.2008 or later, the peer range of oxlint 1.98.0.

```diff
- "oxlint": "1.93.0"
+ "oxlint": "1.98.0"
```

A React rule disabled inside a component fails under the React Compiler check of the same fault, such as `react/exhaustive-effect-dependencies` or `react/memo-dependencies`, in place of `react/rule-suppression`. A comment that disables that check too passes, where oxlint 1.93 reported it.
