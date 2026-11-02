# @byarcadia-app/oxfmt-config

An oxfmt preset for byArcadia's Expo apps: the two formatter options that differ from oxfmt's
defaults, `bracketSameLine` and `sortImports`. Every other option keeps oxfmt's default, so the
house style reads in two lines.

The options come from Grateful Me's `.oxfmtrc.json` at
[`7093192f`](https://github.com/byarcadia-app/grateful-me-app-v2/commit/7093192f12926283e78363b0402012cf8720e13a).
Grateful Me keeps its own copy.

## Setup

1. Install it as an exact dev dependency:

   ```sh
   pnpm add -D -E @byarcadia-app/oxfmt-config
   ```

2. Spread it into the app's config, before the app's own keys, as the two sections below show.
   oxfmt's `.oxfmtrc.json` has no `extends`, so the preset goes into a TypeScript config, which
   imports it with a JSON import attribute. Its two values are booleans, so the import fits oxfmt's
   types with no cast. The import needs `resolveJsonModule`, which `expo/tsconfig.base` sets.

The spread is shallow. A key the app sets replaces the preset's value whole: an app's own
`sortImports` object starts from oxfmt's defaults, not from the preset's `true`.

### An app that runs oxfmt itself

The config is `oxfmt.config.mts`. An Expo app's `package.json` sets no `"type": "module"`, and there
Node loads an `oxfmt.config.ts` only after a `MODULE_TYPELESS_PACKAGE_JSON` warning on every run.
An app whose `package.json` sets it may name the file `oxfmt.config.ts`.

```ts
// oxfmt.config.mts
import oxfmtConfig from "@byarcadia-app/oxfmt-config" with { type: "json" };
import { defineConfig } from "oxfmt";

export default defineConfig({
  ...oxfmtConfig,
  ignorePatterns: ["node_modules", ".expo", "dist", "ios", "android"],
});
```

### An app on Vite+

The preset goes into `fmt` in `vite.config.ts`, which `vp fmt` and `vp check` read. Foundation's
root config does the same.

```ts
// vite.config.ts
import oxfmtConfig from "@byarcadia-app/oxfmt-config" with { type: "json" };
import { defineConfig } from "vite-plus";

export default defineConfig({
  fmt: {
    ...oxfmtConfig,
    ignorePatterns: ["node_modules", ".expo", "dist", "ios", "android"],
  },
});
```

## What it sets

| option                  | why                                                                                                                                                                                                                                               |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bracketSameLine: true` | The `>` of a multi-line JSX element stays at the end of its last prop, in place of a line of its own.                                                                                                                                             |
| `sortImports: true`     | Imports sort in oxfmt's default groups, with a blank line between groups: Node's builtins, packages, internal paths (`#…`, `@/…`, `~/…`), relative paths, styles. Grateful Me's `sortImports` object sets oxfmt's defaults, so `true` matches it. |

The preset lists only an option that changes the result, and the test checks that each one does.
Grateful Me's file also restates ten of oxfmt's defaults, which the preset leaves out: `printWidth`
100, `semi`, `singleQuote` off, `trailingComma` `"all"`, `arrowParens` `"always"`,
`bracketSpacing`, `tabWidth` 2, `useTabs` off, `insertFinalNewline` and `sortPackageJson`.

## What it leaves to the app

- **`ignorePatterns`.** Each app has its own generated files and vendored code, and oxfmt resolves
  the patterns against the app's config file.
- **`sortTailwindcss`.** Class sorting names the app's stylesheet and the props its components take
  classes in, such as Grateful Me's `./src/global.css` and `contentContainerClassName`.
- **`overrides`.** Options for the app's own paths.

## Versions

The test formats a Consumer App with the oxfmt that Foundation's Vite+ ships, 0.74.0, and
type-checks its `oxfmt.config.mts` with the TypeScript Foundation pins. oxfmt loads a TypeScript
config on Node 22.18.0 or later, which strips the types.
