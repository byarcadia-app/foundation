---
status: accepted
---

# anti-slop ships as a plugin pinned to one oxlint

`@byarcadia-app/anti-slop` is a public Tool that holds one oxlint JS plugin and nothing else. A Consumer App installs it as a dev dependency in place of a vendored copy and turns on the rules it wants. oxlint documents JS plugins as alpha and outside semver, patches included, so the Tool names the exact oxlint it is tested on as an optional peer and releases with every Vite+ bump. Foundation lints itself with the build the release ships, resolved through the package's `exports` as a Consumer App resolves it.

## Considered options

- **The plugin plus a shared oxlint config.** One install would carry the rules and the settings. oxlint's `extends` takes a file path, not a package name, and Foundation's and Grateful Me's configs differ well beyond anti-slop. The shared config belongs in a Tool of its own (#49).
- **A caret peer on oxlint.** An app could move oxlint on its own, and an alpha API that breaks in a patch would surface in its lint run instead of at install.
- **A required peer.** An app on Vite+ runs the oxlint inside `vite-plus` and has none of its own, so it would see a missing peer on every install.

## Consequences

- Every Vite+ bump moves anti-slop's `oxlint` peer with its pins and carries a changeset, so it ships a new release. A Consumer App bumps `oxlint` and anti-slop in one commit.
- `@oxlint/plugins` stays an exact dependency: its `definePlugin` and `defineRule` return their input unchanged, so it need not match the oxlint that runs.
- The Tool ships the rules that are generic TypeScript or hold for any byArcadia Expo app, and the upstream rules Foundation leaves off, so no app vendors upstream code. A rule that names one app's paths, components or setup stays in that app. Grateful Me keeps `no-alert-outside-alerts`, `no-database-open-outside-client`, `no-deep-module-import`, `no-expo-ui-outside-reminder-fields`, `no-font-weight-class`, `no-glass-view-outside-icon-button`, `no-heroui-button-outside-button`, `no-process-env-outside-config` and `no-raw-mmkv-access`.
- A repository that is not an Expo app may install it, and nothing is supported for it. A plugin rule stays off until a config lists it, and a rule changes only for Consumer Apps.
- Lint loads `dist`, so a rule edit reaches Foundation's lint after `pnpm build`. `pnpm install` builds it once.
