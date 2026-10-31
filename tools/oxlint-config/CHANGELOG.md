# @byarcadia-app/oxlint-config

## 0.1.0

### Minor Changes

- c21caf4: First release. An oxlint preset for Expo apps that sets the plugins, the `correctness` and
  `suspicious` categories at `error`, `reportUnusedDisableDirectives`, and the rules those categories
  leave at another level, tested on oxlint 1.88.0. An app's `.oxlintrc.json` extends it by path:
  `"extends": ["./node_modules/@byarcadia-app/oxlint-config/preset.json"]`. anti-slop, `ignorePatterns`
  and `--type-aware` stay in the app.
