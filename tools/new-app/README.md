# @byarcadia-app/new-app

The command a new Consumer App starts from. It copies [the Starter](../../GLOSSARY.md) of the last
release into a new folder, with the app's own name and bundle id and the published versions
([ADR 0022](../../docs/adr/0022-a-new-app-is-copied-from-the-starter.md)). A second command makes
such an app from the Starter of a pull request and runs its Gate.

The Tool is private and never packed: the root's scripts run its `src` with Node, which strips the
types.

## Usage

```sh
pnpm new-app <path> [--name <display name>] [--bundle-id <id>] [--analytics]
pnpm new-app ../daylight-arc   # "Daylight Arc", com.byarcadia.daylightarc
```

`<path>` is a folder that does not exist, outside this repository. Its name is the app's: lowercase
words of letters and digits joined by single hyphens, the first opening with a letter. The display
name defaults to those words with capitals, at most 30 characters, and the bundle id to
`com.byarcadia.` with the words joined.

The command checks the name, the bundle id and the path first, and reads all it needs before it
writes, so a refusal writes no app. Its steps:

1. fetch the tags of `origin`, take the release with the newest commit among the `@byarcadia-app/*`
   tags, and name it. A release that holds no `starter/`, or no analytics option under
   `--analytics`, stops the command.
2. copy the files git holds under `starter/` at that release, and write the published version of
   each Package and Tool in place of `workspace:`, and the release's catalog version in place of
   `catalog:`.
3. write the app's name, display name and bundle id in place of `starter`, `Starter` and
   `com.byarcadia.starter`, in every text file but the synced skills and `skills-lock.json`. An
   address, "the Starter" and the folder `starter/` name Foundation's, and stay.
4. write `packageManager` and a `pnpm-workspace.yaml` of the app's own, from
   [`template/pnpm-workspace.yaml`](template/pnpm-workspace.yaml): the supply-chain settings, no
   pnpm link of a Package's skill, and `react-dom` and `@react-native/metro-config` held to the
   app's React and React Native.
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

[`template/analytics/`](template/analytics) holds the new files and `edits.json`, the lines added to
the Starter's own files. The command reads both from the release it takes the Starter from, so they
match it. An edit whose line the Starter does not hold exactly once writes no app, and a test of the
Gate fails on the Starter change that loses one.

## The check of a pull request

```sh
pnpm new-app:check [--since <ref>]
```

It builds, packs each public Package and Tool an app is made of, makes an app without analytics and
one with it from the Starter of `HEAD`, each installing those tarballs, runs each step above but
`mcp:setup`, makes each app's first commit and runs its Gate, `pnpm check`. The commit fails the
check when the hooks are off, when they refuse it and when they change a file. It removes the apps
either way. It reads
commits, so an uncommitted edit of the Starter or of `template/analytics/`
stays out.

`.github/workflows/new-app.yaml` runs it on a pull request that is no draft. With `--since`, it
does nothing unless `HEAD` changes, since it left that ref, something an app is made of: the
Starter, this Tool, each unit the Starter or `--analytics` installs with the workspace units that one
lists, the build config, the root `package.json`, the pnpm catalog or lockfile, or that workflow. Its check is
not required to merge.

The packed Packages stand in for the published ones, so a pull request that breaks a Package and
fixes the Starter passes before the release.
