# @byarcadia-app/new-app

The command a new Consumer App starts from. It copies [the Starter](../../GLOSSARY.md) of the last
release into a new folder, with the app's own name and bundle id and the published versions
([ADR 0022](../../docs/adr/0022-a-new-app-is-copied-from-the-starter.md)). A second command makes
such an app from the Starter of a pull request and runs its Gate.

The Tool is private and never packed: the root's scripts run its `src` with Node, which strips the
types.

## Usage

```sh
pnpm new-app <path> [--name <display name>] [--bundle-id <id>] [--analytics] [--payments <value>] [--widgets] [--live-activity] [--backup]
pnpm new-app ../daylight-arc   # "Daylight Arc", com.byarcadia.daylightarc
```

`<path>` is a folder that does not exist, outside this repository. Its name is the app's: lowercase
words of letters and digits joined by single hyphens, the first opening with a letter. The display
name defaults to those words with capitals, at most 30 characters, and the bundle id to
`com.byarcadia.` with the words joined.

The command checks the name, the bundle id, the value of `--payments` and the path first, and reads
all it needs before it writes, so a refusal writes no app. Its steps:

1. fetch the tags of `origin`, take the release with the newest commit among the `@byarcadia-app/*`
   tags, and name it. A release that lacks `starter/`, or an option the
   command is given, stops it.
2. copy the files git holds under `starter/` at that release, and write the published version of
   each Package and Tool in place of `workspace:`, and the release's catalog version in place of
   `catalog:`.
3. write the app's name, display name and bundle id in place of `starter`, `Starter` and
   `com.byarcadia.starter`, in every text file but the synced skills and `skills-lock.json`. An
   address, "the Starter" and the folder `starter/` name Foundation's, and stay.
4. write `packageManager` and a `pnpm-workspace.yaml` of the app's own, from
   [`template/pnpm-workspace.yaml`](template/pnpm-workspace.yaml): the supply-chain settings, no
   pnpm link of a Package's skill, `react-dom` and `@react-native/metro-config` held to the app's
   React and React Native, and a `css-select` with a patched `domutils` under `react-native-svg`.
5. start a local git repository, with no commit and no remote.
6. run, in the app, `pnpm install` and the app's scripts `format:fix`, `acknowledgements`,
   `skills:sync` and `mcp:setup`, and print each one that did not finish as the command that runs it
   again, with exit code 1. After a failed install none of the others runs. The install turns the
   app's git hooks on, in the repository of step 5.

The command creates no account, record, key or remote repository. `mcp setup` registers the stack's
MCP servers with `claude` on this machine.

## Analytics

`--analytics` makes the app with [`@byarcadia-app/analytics`](../../packages/analytics/README.md).
Without it the app holds no analytics code, dependency or key, so an app that promises its users
none has none. With it, the app also holds:

- the Package and `posthog-react-native`, at the release's versions, and `expo-application`,
  `expo-device` and `expo-file-system`, which `pnpm expo install` takes at the app's SDK versions
  right after the install. `pnpm add --save-exact` then adds each at the version installed, so the
  app pins it exactly. Where `expo install` fails, the command prints this `pnpm add`
  with `INSTALLED_VERSION` for the dev to fill in;
- `src/infra/analytics/`, with an event registry that names no event yet, the switch in the app's
  storage, and `startAnalytics` and screen tracking in the root layout;
- `EXPO_PUBLIC_POSTHOG_API_KEY`, read by `src/config/` and empty in `.env.example`;
- its Primitive, and the lint rule that keeps `posthog-react-native` in that folder.

The command never asks for the project key. It prints where the key goes: `.env.local`, and each
EAS environment the app builds in. The app sends to PostHog's EU host.

[`template/analytics/`](template/analytics) holds [what the option adds](#what-an-option-adds).

## Payments

`--payments` makes the app with [`@byarcadia-app/payments`](../../packages/payments/README.md), and
its value says how the app earns:

| value                 | offering `default`                                         | offering `rescue`     |
| --------------------- | ---------------------------------------------------------- | --------------------- |
| `lifetime`            | one Lifetime unlock                                        | none                  |
| `lifetime-rescue`     | one Lifetime unlock                                        | a cheaper one         |
| `subscription`        | a monthly and an annual plan, the free trial on the annual | none                  |
| `subscription-rescue` | a monthly and an annual plan, the free trial on the annual | a cheaper annual plan |

Without it the app holds no purchase code, dependency or key. With it, the app also holds:

- the Package and `react-native-purchases`, at the release's versions;
- `src/infra/payments/`, which configures RevenueCat once from the root layout, refuses a Test Store
  key in a Release build and reports failures by the Package's policy, and
  `src/providers/payments-provider.tsx`, which mounts the provider. Without a key the app runs and
  sells nothing;
- `EXPO_PUBLIC_REVENUECAT_KEY`, read by `src/config/` and empty in `.env.example`;
- `docs/agents/payments.md`: the products, packages and offerings of the value to create, and what
  its paywall reads from `useOfferings` and `usePaywall`;
- its Primitive, and the lint rule that keeps `react-native-purchases` in that folder;
- in `.github/dependabot.yml`, an ignore of a new major of `react-native-purchases`, since the
  Package takes one major of it as its peer;
- with `--analytics` too, each event of the Package in the app's event registry, and the handler
  that sends it there.

The wiring is the same for every value: only that doc differs. The app holds no paywall, no restore
row and no message, which it draws and words itself, and the command creates no product, price or
offering. It never asks for the RevenueCat key, and prints where the key goes.

[`template/payments/`](template/payments) holds [what the option adds](#what-an-option-adds), with the
part of the doc each value has of its own in `models/`, and
[`template/payments-analytics/`](template/payments-analytics) what only an app with both options holds.

## Widgets and a Live Activity

Two options, since an app may want one without the other:

| option            | the app starts with                                                          |
| ----------------- | ---------------------------------------------------------------------------- |
| `--widgets`       | one bare Home Screen widget, and the write of its value as the app starts    |
| `--live-activity` | one bare Live Activity, its start, update and end, and the tap on its button |

Without them the app holds no `expo-widgets` and no extension. With either, or with both, the app
also holds:

- `expo-widgets` and the `@expo/ui` its layouts import, at the release's versions. The app's
  Dependabot leaves `expo-widgets` alone, since a later patch of it brings a second `@expo/ui`, and
  `expo-router`, since a later patch of it asks for a newer one;
- one extension target and one app group in `app.config.ts`, whose ids follow the bundle id of the
  build variant;
- `src/infra/widgets/`, the one folder that imports `expo-widgets`, with its lint rule and its
  Primitive;
- `docs/agents/widgets.md`: what holds for a layout that is compiled alone, and the examples the app
  replaces.

The base ends where the drawing starts. An example is a system text on a system colour, and nothing
in the app starts the Live Activity. The command registers no id: it prints that the first build for
a device does, in the dev's own Apple account.

[`template/widget-extension/`](template/widget-extension) holds [what both add](#what-an-option-adds),
[`template/widgets/`](template/widgets) and [`template/live-activity/`](template/live-activity) what
each adds of its own.

## A copy of the data in iCloud

`--backup` makes the app with [`@byarcadia-app/backup`](../../packages/backup/README.md), which keeps a
copy of its database in the person's own iCloud. It is off: nothing leaves the device before
the person's "OK" to a notice, or their yes to a question where the data is sensitive, and a test of
the app holds that. Without it the app holds no code, dependency or entitlement of iCloud. With it,
the app also holds:

- the Package and `react-native-cloud-storage`, at the release's versions. The app's Dependabot
  ignores a new major of the SDK, since the Package takes one major of it as its peer;
- the SDK's config plugin in `app.config.ts`: the iCloud entitlement, and a container for each build
  variant, `iCloud.<bundle id>`;
- `src/infra/icloud/`, the one folder that imports the SDK, with its lint rule;
- `src/modules/backup/`, with the one backup over the app's database, and the component in the root
  layout that saves a copy as the person leaves the app;
- `src/db/copy-source.ts`, which says what a copy holds and brings an older one to the app's schema,
  and `src/db/journal.ts`, the migrations that it and the gate run;
- the entry of the person's choice in the app's storage, the Package's operations in the list of error
  reporting, and its Primitive;
- in `vitest.config.mts`, the Package's fake in place of the SDK, and a `.sql` file read as text;
- `docs/agents/backup.md`: what to settle with the first table, the screens to draw and when each
  shows, the copies as a step of "Delete all data", and what the dev does by hand.

The app holds no screen and no text of it: the notice or the question, the switch and "Undo" are its own
to draw, and until the person's answer calls `setEnabled(true)` no copy is made. The command registers
no container: it prints that the first build for a device does, in the dev's own Apple account.

[`template/backup/`](template/backup) holds [what the option adds](#what-an-option-adds).

## What an option adds

A folder of `template/` holds the option's new files, each at its path in the app plus `.template`,
and `edits.json`, the lines it adds to files the app has. The command reads them from the release it
takes the Starter from, so they match it. An edit whose line the app does not hold exactly once
writes no app, and a test of the Gate fails on the Starter change that loses one.

What an option installs beyond the Packages' own peers, `expo-widgets` and `@expo/ui`, this Tool lists
as a dev dependency: nothing here imports them, and the lockfile holds them to the seven days and the
audit.

## The check of a pull request

```sh
pnpm new-app:check [--since <ref>]
```

It builds, packs each public Package and Tool an app is made of, makes an app with no option and one
with `--analytics --payments subscription-rescue --widgets --live-activity --backup` from the Starter of
`HEAD`, each installing those tarballs, runs each step above except `mcp:setup`, then
`pnpm peers check`, makes each app's first commit and runs its Gate, `pnpm check`. The commit fails
the check when the hooks are off, when they refuse it and when they change a file. It removes the
apps either way. It reads commits, so an uncommitted edit of the Starter or of an option's
`template/` folder stays out. The peers check is there for what an option adds, which may turn on an
optional peer that the Starter's own install never checks.

`.github/workflows/new-app.yaml` runs it on a pull request that is no draft. With `--since`, it
does nothing unless `HEAD` changes, since it left that ref, something an app is made of: the
Starter, this Tool, each unit the Starter or an option installs with the workspace units that one
lists, the build config, the root `package.json`, the pnpm catalog or lockfile, or that workflow. Its check is
not required to merge.

The packed Packages stand in for the published ones, so a pull request that breaks a Package and
fixes the Starter passes before the release.
