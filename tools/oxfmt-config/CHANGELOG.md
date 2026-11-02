# @byarcadia-app/oxfmt-config

## 0.1.0

### Minor Changes

- da5d962: First release. An oxfmt preset for Expo apps that sets the two options that differ from oxfmt's
  defaults, `bracketSameLine` and `sortImports`, tested on oxfmt 0.74.0. An app spreads it into its
  `oxfmt.config.mts`, or into `fmt` in `vite.config.ts` on Vite+, imported with
  `with { type: "json" }`. `ignorePatterns`, `sortTailwindcss` and `overrides` stay in the app.
