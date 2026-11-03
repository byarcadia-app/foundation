# @byarcadia-app/native-fingerprint

A command that holds an Expo app's native surface to its `version`. When the app's `runtimeVersion`
policy is `appVersion`, EAS Update sends each update to every binary of the same `version`. A native
change under a `version` that binaries already ship would reach them in an update, and they lack the
native code it needs. `native-fingerprint` computes Expo's fingerprint of the native surface and
compares it with `native-fingerprint.json`, which records the fingerprint and its `version`.

The command comes from Grateful Me's `scripts/native-fingerprint.mjs` at
[`7093192f`](https://github.com/byarcadia-app/grateful-me-app-v2/commit/7093192f12926283e78363b0402012cf8720e13a).
Grateful Me keeps its own copy.

## Setup

The app runs Expo SDK 57 or 58, and its config sets `runtimeVersion: { policy: "appVersion" }`.
The Tool loads `expo/fingerprint` and `expo/config` from the app's own `expo`, so it installs no
`expo` of its own.

1. Install it as an exact dev dependency:

   ```sh
   pnpm add -D -E @byarcadia-app/native-fingerprint
   ```

2. Add two scripts. `env -u` runs the command without the variable that switches the app config to
   a development variant, so the record holds the config the store's users run, whatever the shell
   exports. An app whose config reads no such variable drops it.

   ```jsonc
   // package.json
   {
     "scripts": {
       "fingerprint:check": "env -u APP_VARIANT native-fingerprint",
       "fingerprint:update": "env -u APP_VARIANT native-fingerprint --write",
     },
   }
   ```

3. Record the fingerprint with `pnpm fingerprint:update`, and commit `native-fingerprint.json`.
4. Run `pnpm fingerprint:check` wherever the app runs its checks: CI, a pre-push hook.

## Usage

| command                              | what it does                                                                                    |
| ------------------------------------ | ----------------------------------------------------------------------------------------------- |
| `native-fingerprint`                 | passes when the native surface matches the record, and the record holds the app's `version`     |
| `native-fingerprint --write`         | records the fingerprint, and refuses one that changed under the recorded `version`              |
| `native-fingerprint --write --force` | records the fingerprint under the recorded `version`, for a native package's JavaScript release |

The command exits with 0 when it passes or records, 1 when it fails, and 2 with the usage on any
other arguments. Each failure says what to do, in terms of the bare command; run it through the
app's scripts, so `env -u` applies:

- **The native surface changed under the recorded `version`.** It lists each entry added, removed
  or changed. Bump `version` in the app config, then run `--write`. `--force` is only for a release
  of a native package that changed no native code; unsure, bump.
- **The record holds another `version`.** Run `--write`.
- **The record is missing.** Run `--write`.
- **The record is not one the command wrote**, such as one a merge left conflicted. Run
  `--write --force`.

## What it fingerprints

- **The platforms of the app config's `platforms`**, iOS, Android or both. Expo fills in both when
  the config names none.
- **Expo's default sources**, past three skips: `version` keys the record, and neither `.gitignore`
  nor `package.json` scripts reach a binary. A `fingerprint.config.js` in the app still applies,
  except its `platforms` and `sourceSkips`, which the command sets.
- **One entry per package and per app config key.** Expo hashes each autolinking config and the app
  config as one source; the record splits them, so a failure names the package or key that moved.
- **A package wherever pnpm's store put it.** The store path carries a hash of the package's peers,
  which moves with a peer such as `@babel/core`; the record drops it, so one package at one version
  hashes the same.

## What it leaves to the app

- **The variant.** The app's script unsets the variable its config reads, as in Setup.
- **The `runtimeVersion` policy.** The command takes `appVersion` as given and never reads
  `runtimeVersion`; under another policy its record guards nothing.

## Versions

The packed command runs on an app on Expo SDK 57.0.31 and one on 58.0.19. SDK 58 writes React
Native's autolinking config as a list where SDK 57 keys it by package; both split per package. An
SDK whose `expo/fingerprint` or `expo/config` lacks a call the command makes fails with that call
named. Its tests run on Node 24, against a fake `expo`.
