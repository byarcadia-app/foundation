# @byarcadia-app/locale-keys

## 0.1.0

### Minor Changes

- fda09ce: First release. A `locale-keys` command that fails on a locale key no code in an app's `src/`
  reads, and names each bundle that holds it. A key is read when a string literal equals it or its
  plural base, or when a template that starts with a fixed segment matches it, such as
  `` `onboarding.paths.${id}.title` ``. It reads the bundles `src/localization/<language>/<namespace>.json`
  and never edits them.
