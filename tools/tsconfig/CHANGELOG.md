# @byarcadia-app/tsconfig

## 0.1.0

### Minor Changes

- 2d3b735: First release. A TypeScript preset for Expo apps that sets `strict`, `noUncheckedIndexedAccess`
  and `verbatimModuleSyntax`, and stops `target` and `lib` at ES2022, the ceiling Hermes sets, with
  `DOM`. An app lists it after Expo's base: `"extends": ["expo/tsconfig.base", "@byarcadia-app/tsconfig"]`.
  `paths`, `include` and `exclude` stay in the app.
