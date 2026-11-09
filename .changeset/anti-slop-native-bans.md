---
"@byarcadia-app/anti-slop": minor
---

**Breaking:** anti-slop holds only the rules oxlint cannot express. `no-stylesheet-create`, `no-live-query`, `no-reanimated-run-on`, `no-reference-import`, `no-manual-memoization` and `no-heroui-button-outside-button` leave the plugin: each is a config entry with a message on oxlint's `no-restricted-imports` or `no-restricted-properties` (README, "Bans oxlint covers"). `no-conditional-empty-object-spread`, `no-known-value-widening`, `no-shape-in-symbol-names` and `no-cross-platform-branch` are no longer registered. `no-hardcoded-jsx-text` reports only strings, templates and concatenations in braces; text between tags is `react/jsx-no-literals`.

```diff
- "anti-slop/no-stylesheet-create": "error",
+ "no-restricted-properties": ["error", { "object": "StyleSheet", "property": "create", "message": "…" }],

- "anti-slop/no-live-query": "error",
+ "no-restricted-imports": ["error", { "patterns": [{ "group": ["drizzle-orm/expo-sqlite", "drizzle-orm/expo-sqlite/*"], "importNames": ["useLiveQuery"], "message": "…" }] }],
```

A native entry refuses `import * as NS` of a restricted module whole and does not see `require` or `await import()`.
