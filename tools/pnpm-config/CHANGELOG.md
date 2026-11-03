# @byarcadia-app/pnpm-config

## 0.1.1

### Patch Changes

- 051dea4: The published `package.json` keeps the `pnpm.config` field, which names `config.yaml`. Without it
  pnpm refuses the Tool as a config dependency with `ERR_PNPM_INVALID_CONFIG_DEPENDENCY_ENTRY`, so
  0.1.0 cannot be used. pnpm keeps the field when it packs from 12.16.0, the version Foundation packs
  the Tool with.

## 0.1.0

### Minor Changes

- 1994122: First release. A pnpm config dependency that sets byArcadia's supply-chain policy:
  `minimumReleaseAge: 10080`, `minimumReleaseAgeStrict`, `blockExoticSubdeps`,
  `trustPolicy: no-downgrade` and `strictDepBuilds`, tested on pnpm 12.15.0. An app pins it under
  `configDependencies` with its integrity and delegates the five settings to it through `include`.
  Exclusions, `allowBuilds`, `audit`, `overrides` and catalogs stay in the app.
