# @byarcadia-app/oxlint-config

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
