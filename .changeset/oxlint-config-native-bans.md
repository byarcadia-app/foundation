---
"@byarcadia-app/oxlint-config": minor
---

**Breaking:** the preset bans `StyleSheet.create` through `no-restricted-properties`, and heroui-native's `Button`, Reanimated's `runOnJS` and `runOnUI`, drizzle's `useLiveQuery` and code from `references/` through `no-restricted-imports`, each with the message the reader sees. An app that calls or imports one of them fails lint until it moves to the way the message names. `layerOverrides` holds the four import bans in each override, so they reach every file of every Layer, and its map takes `buttonWrappers`: the files that wrap heroui-native's `Button` into the app's own, which import it.

An app that sets its own `no-restricted-imports` or `no-restricted-properties` replaces the preset's whole, so the main export holds the bans for it to spread: `importBans()`, with `importBans({ wrapsButton: true })` for a file that wraps the `Button`, and `propertyBans()`. An override the app adds after `layerOverrides`, such as one for a Package candidate, spreads `importBans()` the same way.

```ts
import oxlintConfig, { importBans, propertyBans } from "@byarcadia-app/oxlint-config";
```
