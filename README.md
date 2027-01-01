<h1 align="center">foundation</h1>

<p align="center"><strong>Building blocks for Expo and React Native apps. Every Package ships an agent skill that sets it up.</strong></p>

<p align="center">
  <a href="https://github.com/byarcadia-app/foundation/actions/workflows/quality-gate.yaml"><img src="https://github.com/byarcadia-app/foundation/actions/workflows/quality-gate.yaml/badge.svg" alt="CI status"></a>
  <a href="./LICENSE"><img src="https://img.shields.io/github/license/byarcadia-app/foundation.svg?color=0891b2" alt="license"></a>
  <a href="https://www.npmjs.com/org/byarcadia-app"><img src="https://img.shields.io/badge/npm-%40byarcadia--app-0891b2" alt="npm scope"></a>
</p>

Foundation is the code byArcadia's Expo apps share, published to npm under `@byarcadia-app/*`. A
Package runs inside an app. A Tool runs on Node while an app is built, linted or tested. Each one is
versioned on its own.

- **Typed at the boundary.** Analytics events, stored values and imported files go through one
  registry or one zod schema each.
- **The app owns every vendor SDK.** A Package takes the client the app configured, so every option
  of the SDK stays in reach ([ADR 0007](docs/adr/0007-the-consumer-app-owns-every-vendor-sdk.md)).
- **An agent skill in every Package.** Its tarball carries a skill that tells a coding agent how to install
  the Package, wire it and upgrade across a breaking change.
- **Privacy by default.** Analytics drops what the allowlist does not name, and error reports keep
  what a person wrote off Sentry.

## Requirements

- React Native 0.88 or newer and React 19, in an Expo app. `ui` targets iOS.
- Node 24 for the Tools.
- Each Package's README lists its peers and the versions it is tested on.

## Packages

| Package                                                 | what it gives an app                          | npm                                                                                                                                     |
| ------------------------------------------------------- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| [`agent-skills`](packages/agent-skills/README.md)       | the vendor skills an app syncs, pinned        | [![npm](https://img.shields.io/npm/v/@byarcadia-app/agent-skills.svg)](https://www.npmjs.com/package/@byarcadia-app/agent-skills)       |
| [`analytics`](packages/analytics/README.md)             | typed PostHog events, with an allowlist       | [![npm](https://img.shields.io/npm/v/@byarcadia-app/analytics.svg)](https://www.npmjs.com/package/@byarcadia-app/analytics)             |
| [`backup`](packages/backup/README.md)                   | a copy of the database in the person's iCloud | [![npm](https://img.shields.io/npm/v/@byarcadia-app/backup.svg)](https://www.npmjs.com/package/@byarcadia-app/backup)                   |
| [`biometrics`](packages/biometrics/README.md)           | biometric unlock and an app lock              | [![npm](https://img.shields.io/npm/v/@byarcadia-app/biometrics.svg)](https://www.npmjs.com/package/@byarcadia-app/biometrics)           |
| [`data-export`](packages/data-export/README.md)         | the file a person exports and imports back    | [![npm](https://img.shields.io/npm/v/@byarcadia-app/data-export.svg)](https://www.npmjs.com/package/@byarcadia-app/data-export)         |
| [`database`](packages/database/README.md)               | Drizzle on expo-sqlite, a migration gate      | [![npm](https://img.shields.io/npm/v/@byarcadia-app/database.svg)](https://www.npmjs.com/package/@byarcadia-app/database)               |
| [`dates`](packages/dates/README.md)                     | calendar days, times of day and durations     | [![npm](https://img.shields.io/npm/v/@byarcadia-app/dates.svg)](https://www.npmjs.com/package/@byarcadia-app/dates)                     |
| [`device-location`](packages/device-location/README.md) | the location permission and one position      | [![npm](https://img.shields.io/npm/v/@byarcadia-app/device-location.svg)](https://www.npmjs.com/package/@byarcadia-app/device-location) |
| [`error-reporting`](packages/error-reporting/README.md) | Sentry with privacy defaults                  | [![npm](https://img.shields.io/npm/v/@byarcadia-app/error-reporting.svg)](https://www.npmjs.com/package/@byarcadia-app/error-reporting) |
| [`i18n`](packages/i18n/README.md)                       | i18next options and plural rules              | [![npm](https://img.shields.io/npm/v/@byarcadia-app/i18n.svg)](https://www.npmjs.com/package/@byarcadia-app/i18n)                       |
| [`payments`](packages/payments/README.md)               | RevenueCat purchases and paywalls             | [![npm](https://img.shields.io/npm/v/@byarcadia-app/payments.svg)](https://www.npmjs.com/package/@byarcadia-app/payments)               |
| [`reminders`](packages/reminders/README.md)             | local weekly reminders                        | [![npm](https://img.shields.io/npm/v/@byarcadia-app/reminders.svg)](https://www.npmjs.com/package/@byarcadia-app/reminders)             |
| [`search`](packages/search/README.md)                   | text folded for search, matches marked        | [![npm](https://img.shields.io/npm/v/@byarcadia-app/search.svg)](https://www.npmjs.com/package/@byarcadia-app/search)                   |
| [`storage`](packages/storage/README.md)                 | typed MMKV storage parsed with zod            | [![npm](https://img.shields.io/npm/v/@byarcadia-app/storage.svg)](https://www.npmjs.com/package/@byarcadia-app/storage)                 |
| [`store-review`](packages/store-review/README.md)       | the store rating prompt, asked early          | [![npm](https://img.shields.io/npm/v/@byarcadia-app/store-review.svg)](https://www.npmjs.com/package/@byarcadia-app/store-review)       |
| [`ui`](packages/ui/README.md)                           | screens, buttons and alerts on HeroUI Native  | [![npm](https://img.shields.io/npm/v/@byarcadia-app/ui.svg)](https://www.npmjs.com/package/@byarcadia-app/ui)                           |

## Tools

| Tool                                             | what it does                                               | npm                                                                                                                                 |
| ------------------------------------------------ | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| [`anti-slop`](tools/anti-slop/README.md)         | an oxlint plugin for what oxlint misses                    | [![npm](https://img.shields.io/npm/v/@byarcadia-app/anti-slop.svg)](https://www.npmjs.com/package/@byarcadia-app/anti-slop)         |
| [`oxlint-config`](tools/oxlint-config/README.md) | the oxlint preset the apps share                           | [![npm](https://img.shields.io/npm/v/@byarcadia-app/oxlint-config.svg)](https://www.npmjs.com/package/@byarcadia-app/oxlint-config) |
| [`scripts`](tools/scripts/README.md)             | `bascripts`: MCP, skills, types, simulator, App Store data | [![npm](https://img.shields.io/npm/v/@byarcadia-app/scripts.svg)](https://www.npmjs.com/package/@byarcadia-app/scripts)             |

## The Starter

[`starter/`](starter/) is the bare Consumer App a new app is copied from
([ADR 0022](docs/adr/0022-a-new-app-is-copied-from-the-starter.md)): the config files, the root
layout, `infra/`, the database wiring, the English, German and Polish Locales and one empty screen.
It installs the Packages from this workspace, so a change that breaks it fails the Gate here. It is
private and never released.

## Set up a Consumer App

A new app comes wired from the Starter: [`pnpm new-app`](tools/new-app/README.md) makes it, and the
[`byarcadia-app-app-setup` skill](packages/agent-skills/README.md#byarcadia-app-app-setup) takes it
through the accounts and keys. An app that already runs installs a Package with
`pnpm add @byarcadia-app/<name>`; its README holds its setup.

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

Report a bug or propose a change in an issue: pull requests from outside the repository are not
merged, as [`CONTRIBUTING.md`](CONTRIBUTING.md) says.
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
- A pull request that changes `ui` or an input of the bundle check also runs `pnpm bundle-check`,
  beside `pnpm check` ([when it runs](tools/bundle-check/README.md#when-it-runs)).
- The release runs `pnpm check`, then `pnpm bundle-check` and `pnpm bundle-check:test`: Metro bundles the packed Packages for
  iOS, and a failure stops the publish. Run both after `pnpm build` to see a release's result.
  [Commands](docs/contributing/commands.md) lists each one.

## License

MIT
