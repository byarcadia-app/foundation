# @byarcadia-app/pnpm-config

## 0.1.0

### Minor Changes

- 1994122: First release. A pnpm config dependency that sets byArcadia's supply-chain policy:
  `minimumReleaseAge: 10080`, `minimumReleaseAgeStrict`, `blockExoticSubdeps`,
  `trustPolicy: no-downgrade` and `strictDepBuilds`, tested on pnpm 12.15.0. An app pins it under
  `configDependencies` with its integrity and delegates the five settings to it through `include`.
  Exclusions, `allowBuilds`, `audit`, `overrides` and catalogs stay in the app.
