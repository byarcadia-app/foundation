# @byarcadia-app/foundation

Open-source building blocks shared by byArcadia's Expo apps, published to npm under the
`@byarcadia-app/*` scope. A Package runs inside an app. A Tool runs on Node while an app is built,
linted or tested. Each one is versioned on its own.

## Packages

| Package                                                 | what it gives an app                         |
| ------------------------------------------------------- | -------------------------------------------- |
| [`analytics`](packages/analytics/README.md)             | typed PostHog events, with an allowlist      |
| [`biometrics`](packages/biometrics/README.md)           | biometric unlock and an app lock             |
| [`data-export`](packages/data-export/README.md)         | the file a person exports and imports back   |
| [`database`](packages/database/README.md)               | Drizzle on expo-sqlite, a migration gate     |
| [`dates`](packages/dates/README.md)                     | calendar days, times of day and durations    |
| [`error-reporting`](packages/error-reporting/README.md) | Sentry with privacy defaults                 |
| [`i18n`](packages/i18n/README.md)                       | i18next options and plural rules             |
| [`payments`](packages/payments/README.md)               | RevenueCat purchases and paywalls            |
| [`reminders`](packages/reminders/README.md)             | local weekly reminders                       |
| [`search`](packages/search/README.md)                   | text folded for search, matches marked       |
| [`storage`](packages/storage/README.md)                 | typed MMKV storage parsed with zod           |
| [`store-review`](packages/store-review/README.md)       | the store rating prompt, at most 3 a year    |
| [`ui`](packages/ui/README.md)                           | screens, buttons and alerts on HeroUI Native |

## Tools

| Tool                                             | what it does                            |
| ------------------------------------------------ | --------------------------------------- |
| [`anti-slop`](tools/anti-slop/README.md)         | an oxlint plugin for what oxlint misses |
| [`oxlint-config`](tools/oxlint-config/README.md) | the oxlint preset the apps share        |

## Set up a Consumer App

Once per app. Install a Package with `pnpm add @byarcadia-app/<name>`; its README holds its setup.

- One owner publishes every Package, and a fix to one releases the Packages that depend on it.
  An app with a release-age gate lists `@byarcadia-app/*` under `minimumReleaseAgeExclude`
  in its `pnpm-workspace.yaml`.
- Packages ship ESM with type declarations, and the app owns every vendor SDK
  ([ADR 0007](docs/adr/0007-the-consumer-app-owns-every-vendor-sdk.md)).
- The app lays out `src/` in Layers, and each Package's examples name their files there
  ([ADR 0012](docs/adr/0012-consumer-apps-lay-out-src-in-layers.md)). A Layer imports only from the
  Layers below it, and the ADR says which those are and where a file goes. An app that has a layout
  of its own keeps it.

  ```
  src/
    app/           Expo Router routes
    providers/     app-wide React providers
    modules/       features and product logic, one folder each
    db/            the database layer
    shared/        UI, hooks and helpers two or more modules use
    infra/         one folder per SDK or Package wired for the whole app
    localization/  the i18n instance and the bundles
    config/        env and app constants
  ```

  `infra/` creates an SDK's client, and `providers/` wraps the app with it only when React needs
  it. Sentry and PostHog need no wrapper with the Packages; the READMEs of
  [`error-reporting`](packages/error-reporting/README.md#no-sentrywrap) and
  [`analytics`](packages/analytics/README.md#no-posthogprovider) say why.

- The app keeps one agent doc for `src/`, `src/AGENTS.md`, with `src/CLAUDE.md` a symlink to it:
  what each Layer holds, where a new file goes and which doc to read. A module gets a file of its
  own only for a trap its code cannot show.

- With `experiments.typedRoutes` on, run `expo customize tsconfig.json` before the type check in a
  fresh clone or in CI: Expo Router types `Href` from `.expo/types/router.d.ts`, which `expo start`
  writes, and this command writes it without Metro.

## Contributing

[`CONTRIBUTING.md`](CONTRIBUTING.md) says how to propose a change and what a pull request carries.
[`GLOSSARY.md`](GLOSSARY.md) defines the terms, [`docs/adr/`](docs/adr/) records the decisions and
[`docs/contributing/`](docs/contributing/commands.md) holds the commands and how to add a Package or a
Tool. Report a vulnerability as [`SECURITY.md`](SECURITY.md) says. Everyone who takes part follows the
[Code of Conduct](CODE_OF_CONDUCT.md).

## Releasing

A merged changeset releases a Package or a Tool to npm.
[Releasing](docs/contributing/releasing.md) says how.

## Where the checks run

- A pull request, a merge queue run and a push to `main` run `pnpm check`: the format, lint, type check, tests,
  build, API reports, the catalog and Dependabot policy (`pnpm catalog-check`) and the Checks.
  It runs no Metro export.
- The release runs `pnpm check`, then `pnpm bundle-check` and `pnpm bundle-check:test`: Metro bundles the packed Packages for
  iOS, and a failure stops the publish. Run both after `pnpm build` to see a release's result.
  [Commands](docs/contributing/commands.md) lists each one.

## License

MIT
