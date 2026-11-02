# @byarcadia-app/oxlint-config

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
