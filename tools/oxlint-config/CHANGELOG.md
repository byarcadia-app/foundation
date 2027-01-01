# @byarcadia-app/oxlint-config

## 0.12.0

### Minor Changes

- cb39e62: **Breaking:** the preset refuses more of what an app writes, and `antiSlop` names a rule that only the
  `@byarcadia-app/anti-slop` release beside this one registers, so an app takes both in one commit.

  - `oxc/no-accumulating-spread` fails a reducer that copies its accumulator.
  - The `vitest` rules of the `correctness` and `suspicious` categories run, such as a test left on
    `.only` or `.skip`, an unawaited `expect(…).resolves` and a `toThrow()` with no message. `expect`
    takes a message, and a test may assert through a helper named `expect…`.
  - `toSorted` fails outside test files, since the shipped Hermes lacks it.
  - `antiSlop` turns on `anti-slop/no-component-as-navigator-function`.

  ```diff
  - const sorted = items.toSorted(compare);
  + const sorted = [...items].sort(compare);
  ```

  `propertyBans()` holds the `toSorted` ban, `propertyBans({ runsInNode: true })` leaves it out, and the
  `object` of `RestrictedProperty` is optional. `./testing` adds `routeProblems`, which reports a detail
  route whose `dangerouslySingular` ignores the id. The README's "Fixing what the preset reports" names
  the fix of each report.

## 0.11.1

### Patch Changes

- fbf1d4b: The tarball ships `CHANGELOG.md`, so the breaks of a bump read in `node_modules`.

## 0.11.0

### Minor Changes

- 887cee1: `folderProblems` of `./testing` takes `src/shared/` in `crowded`, with the number of its files outside a topic folder, so an app whose `shared/` is still flat can adopt the test and move them later. One file more fails, and so does a number that is too high. Nothing breaks: an app that does not list `src/shared/` gets a line for each such file.

## 0.10.0

### Minor Changes

- 014bc2b: **Breaking:** `layerOverrides` reads the topic folders inside a folder of an `entered` Layer, such as `src/modules/playback/search/`. A file there imports the root of its Module and another topic by `../`, which was refused. A path that leaves the Module, such as `../../../infra/storage/mmkv`, got past the Layers, the pairs and each `index.ts`, and is refused: import it through `@/`. A folder inside a topic folder imports nothing by `../`.

  ```diff
  - import { storage } from "../../../infra/storage/mmkv";
  + import { storage } from "@/infra/storage";
  ```

  `packageCandidateOverrides` lets a candidate have topic folders too. Both return more overrides than before, so an app that reads one by its index looks it up by `files`.

  `folderProblems` of `./testing` says where the folders of `src/modules/`, `src/infra/` and `src/shared/` leave the layout of ADR 0012. An app runs it as a test, and lists the folders it has yet to split under `crowded`.

## 0.9.0

### Minor Changes

- 6c8e7d5: **Breaking:** the preset's types come from oxlint 1.98.0, the version Vite+ 1.11.1 pins. Its `oxlint` peer moves from 1.93.0 to 1.98.0, so a Consumer App moves `oxlint`, or Vite+, with it. An app that lints with `oxlint-tsgolint` moves it to 7.0.2008 or later, the peer range of oxlint 1.98.0.

  ```diff
  - "oxlint": "1.93.0"
  + "oxlint": "1.98.0"
  ```

  A React rule disabled inside a component fails under the React Compiler check of the same fault, such as `react/exhaustive-effect-dependencies` or `react/memo-dependencies`, in place of `react/rule-suppression`. A comment that disables that check too passes, where oxlint 1.93 reported it.

## 0.8.0

### Minor Changes

- e646e23: Adds `packageCandidateOverrides` to `./layers`, the `./anti-slop` entry with the `antiSlop` preset (the plugin and its rules, with the database owner and the raw-color off-list as options), and the `./testing` entry with `lintImports`, a run of the installed oxlint over fixture imports that shows which one an app's config refuses, with an optional imported `name` for a pair that takes only some names.

## 0.7.0

### Minor Changes

- 4529348: **Breaking:** the preset bans `StyleSheet.create` through `no-restricted-properties`, and heroui-native's `Button`, Reanimated's `runOnJS` and `runOnUI`, drizzle's `useLiveQuery` and code from `references/` through `no-restricted-imports`, each with the message the reader sees. An app that calls or imports one of them fails lint until it moves to the way the message names. `layerOverrides` holds the four import bans in each override, so they reach every file of every Layer, and its map takes `buttonWrappers`: the files that wrap heroui-native's `Button` into the app's own, which import it.

  An app that sets its own `no-restricted-imports` or `no-restricted-properties` replaces the preset's whole, so the main export holds the bans for it to spread: `importBans()`, with `importBans({ wrapsButton: true })` for a file that wraps the `Button`, and `propertyBans()`. An override the app adds after `layerOverrides`, such as one for a Package candidate, spreads `importBans()` the same way.

  ```ts
  import oxlintConfig, { importBans, propertyBans } from "@byarcadia-app/oxlint-config";
  ```

### Patch Changes

- a3245a2: The README says a new app sets one `deepImports` entry, the root layout's import of the Sentry init past `infra/error-reporting/index.ts`, as the `byarcadia-app-app-setup` skill does.

## 0.6.1

### Patch Changes

- 1e4d86e: The npm page links to the repository's issues, where a bug or a change is reported. The release carries npm provenance: the registry shows the commit and the workflow run it was built from.

## 0.6.0

### Minor Changes

- 94bf136: Add the subpath export `@byarcadia-app/oxlint-config/layers`: `layerOverrides` turns an app's map of the Layers of `src/` (ADR 0012) into `no-restricted-imports` overrides, and `ownerPatterns` adds the owner folders of a package to a rule the app writes itself. The overrides also ban `export *` in each `index.ts` another Layer enters through.

  ```ts
  import { layerOverrides } from "@byarcadia-app/oxlint-config/layers";
  ```

## 0.5.0

### Minor Changes

- b93383d: **Breaking:** the `oxlint` peer is 1.93.0, the oxlint that Vite+ 1.6.0 ships, and drops 1.91.0. An app moves its `oxlint`, or its `vite-plus`, with the Tool.

  ```diff
  - "oxlint": "1.91.0"
  + "oxlint": "1.93.0"
  ```

## 0.4.0

### Minor Changes

- d951730: **Breaking:** the preset's types come from oxlint 1.91.0, the version Vite+ 1.5.0 pins. Its `oxlint` peer moves from 1.89.0 to 1.91.0, so a Consumer App moves `oxlint`, or Vite+, with it.

  ```diff
  - "oxlint": "1.89.0"
  + "oxlint": "1.91.0"
  ```

  On oxlint 1.91 the preset's `correctness` category holds `typescript/no-unsafe-enum-assignment`, which reports a plain value assigned or cast to an enum type. `react/immutability` reports a `let` that an effect's cleanup reassigns when the effect also reads a ref; a field the cleanup flips passes.

## 0.3.0

### Minor Changes

- cb69286: **Breaking:** the preset is a config object authored in TypeScript with oxlint's `defineConfig`, and `preset.json` leaves the package. A `.oxlintrc.json` that extended `./node_modules/@byarcadia-app/oxlint-config/preset.json` moves to `oxlint.config.mts` or to `lint` in `vite.config.ts`, and extends the default export (README, "Setup").

  ```diff
  - // .oxlintrc.json
  - { "extends": ["./node_modules/@byarcadia-app/oxlint-config/preset.json"] }
  + // oxlint.config.mts
  + import oxlintConfig from "@byarcadia-app/oxlint-config";
  + import { defineConfig } from "oxlint";
  +
  + export default defineConfig({ extends: [oxlintConfig] });
  ```

  The preset now turns on `typescript/no-unsafe-assignment`, `-return`, `-argument`, `-call` and `-member-access` (off in `*.test.ts(x)` and `test/` files), `typescript/no-non-null-assertion`, `typescript/ban-ts-comment`, `typescript/no-unsafe-function-type`, `typescript/consistent-indexed-object-style`, `typescript/no-import-type-side-effects`, `typescript/consistent-type-definitions` (`type`), `unicorn/filename-case`, `react/rules-of-hooks`, `react/jsx-no-constructed-context-values` and `max-params` (3).

  The package lists `oxlint` 1.89.0 as an optional peer dependency, the version its types come from.

## 0.2.0

### Minor Changes

- 1acd60c: **Breaking:** the package name resolves to a typed entry, a JavaScript module, in place of
  `preset.json`. A config that imported the package name as JSON drops the import attribute: the
  default export holds the same settings.

  ```js
  // before
  import oxlintConfig from "@byarcadia-app/oxlint-config" with { type: "json" };
  // after
  import oxlintConfig from "@byarcadia-app/oxlint-config";
  ```

  The typed entry lets a config in TypeScript extend the preset with no cast. An app on Vite+ extends
  it from `lint` in `vite.config.ts`, and an app on oxlint alone from `oxlint.config.mts`:

  ```ts
  import oxlintConfig from "@byarcadia-app/oxlint-config";

  export default defineConfig({ extends: [oxlintConfig] });
  ```

  `preset.json` ships at the same path, and a `.oxlintrc.json` extends it by that path.

## 0.1.0

### Minor Changes

- c21caf4: First release. An oxlint preset for Expo apps that sets the plugins, the `correctness` and
  `suspicious` categories at `error`, `reportUnusedDisableDirectives`, and the rules those categories
  leave at another level, tested on oxlint 1.88.0. An app's `.oxlintrc.json` extends it by path:
  `"extends": ["./node_modules/@byarcadia-app/oxlint-config/preset.json"]`. anti-slop, `ignorePatterns`
  and `--type-aware` stay in the app.
