# @byarcadia-app/pnpm-config

A pnpm config dependency that carries byArcadia's supply-chain policy: five settings that decide
which releases an install may take and which install scripts may run. A Consumer App delegates them
to the Tool through `include`, so each app that does installs under one policy and does not write
it out by hand.

The settings come from the supply-chain block of Grateful Me's `pnpm-workspace.yaml` at
[`7093192f`](https://github.com/byarcadia-app/grateful-me-app-v2/commit/7093192f12926283e78363b0402012cf8720e13a),
which sets them to the same values as Foundation's. Grateful Me keeps its own copy.

## Setup

The Tool needs pnpm 12.15.0 or later, the first release with `include` and the `pnpm.config` field.
Move the app's `packageManager` there first.

1. Add the Tool under `configDependencies`, pinned with its version and its integrity. pnpm checks
   the tarball against that integrity, and the lockfile cannot replace it, so the policy cannot
   change under the app. Read the integrity with
   `pnpm view @byarcadia-app/pnpm-config@<version> dist.integrity`.
2. Delegate the five settings to it through `include`, and delete them from the app's own
   `pnpm-workspace.yaml`. pnpm gives each setting one owner and fails with
   `ERR_PNPM_DUPLICATE_SETTING` when two sources set it.
3. Set `bootConfig`. pnpm installs config dependencies, and the pnpm that `packageManager` names,
   before it loads their settings, so the policy cannot govern that step. `bootConfig` sets the
   release age and trust policy for it. The integrity pin already fixes the Tool itself, so the
   release age there governs the pnpm that `packageManager` names.

```yaml
# pnpm-workspace.yaml
configDependencies:
  "@byarcadia-app/pnpm-config": "0.1.1+sha512-…"

include:
  "@byarcadia-app/pnpm-config":
    - minimumReleaseAge
    - minimumReleaseAgeStrict
    - blockExoticSubdeps
    - trustPolicy
    - strictDepBuilds

bootConfig:
  minimumReleaseAge: 10080
  minimumReleaseAgeStrict: true
  trustPolicy: no-downgrade
```

A new release of the Tool cannot take over a setting the app keeps. pnpm lets a config dependency
define only the settings `include` delegates to it, and fails with `ERR_PNPM_SETTING_NOT_DELEGATED`
on any other.

## What it sets

| setting                   | value          | why                                                                                                                     |
| ------------------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `minimumReleaseAge`       | `10080`        | A release installs only after seven days, which gives a compromised one time to be found and pulled.                    |
| `minimumReleaseAgeStrict` | `true`         | When no version in a range is old enough, the install fails instead of falling back to an older one.                    |
| `blockExoticSubdeps`      | `true`         | The app's own direct dependencies may come from git or a tarball URL; a transitive one may not.                         |
| `trustPolicy`             | `no-downgrade` | An install fails when a package's provenance or trust signals are weaker than the lockfile records.                     |
| `strictDepBuilds`         | `true`         | An install script nobody reviewed fails the install. The app's `allowBuilds` records which scripts run and which never. |

The file, `config.yaml`, sets these five and nothing else, and the `pnpm.config` field of the
Tool's `package.json` names it.

## What it leaves to the app

Each of these names the app's own dependencies, so it stays in the app's `pnpm-workspace.yaml`:

- **`minimumReleaseAgeExclude`**: the packages that skip the wait, such as `@byarcadia-app/*`,
  whose owner publishes them all.
- **`trustPolicyExclude`**: one exact version per entry, with the reason it is there.
- **`allowBuilds`**: each dependency whose install script someone read, and whether it runs.
- **`audit`**: the `level` and the app's `ignore` list.
- **`overrides` and the catalogs.**

## Versions

The Tool needs pnpm 12.15.0 or later. The test includes `config.yaml` by its path in a temporary
workspace, since a config dependency comes only from the registry. It reads each value back with
`pnpm config get`, run by the pnpm Foundation pins, 12.16.0.

A release is packed with pnpm 12.16.0 or later, the first that keeps `pnpm.config` in the published
`package.json`. Without that field pnpm refuses the Tool with
`ERR_PNPM_INVALID_CONFIG_DEPENDENCY_ENTRY`. The test packs the Tool and checks that its tarball keeps
the field.
