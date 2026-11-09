---
status: accepted
---

# anti-slop ships as a plugin pinned to one oxlint

`@byarcadia-app/anti-slop` is a public Tool that holds one oxlint JS plugin and nothing else. A Consumer App installs it as a dev dependency in place of a vendored copy and turns on the rules it wants. oxlint documents JS plugins as alpha and outside semver, patches included, so the Tool names the exact oxlint it is tested on as an optional peer and releases with every Vite+ bump that moves it. Foundation lints itself with the plugin's TypeScript source, which Node runs by stripping types, so a rule edit reaches lint with no build.

## Considered options

- **The plugin plus a shared oxlint config.** One install would carry the rules and the settings. In `.oxlintrc.json`, oxlint's `extends` takes a file path, not a package name, and Foundation's and Grateful Me's configs differ well beyond anti-slop. The shared config belongs in a Tool of its own (#49).
- **A caret peer on oxlint.** An app could move oxlint on its own, and an alpha API that breaks in a patch would surface in its lint run instead of at install.
- **A required peer.** An app on Vite+ runs the oxlint inside `vite-plus` and has none of its own, so it would see a missing peer on every install.
- **A patch for a peer move.** The plugin's API stays the same, so the peer could count as metadata. But a caret range on the Tool would then pull in a release that the app's own oxlint does not satisfy.
- **`changeset status` in CI.** It asks for a changeset when a unit's files change. Even narrowed by `changedFilePatterns` to `package.json`, it cannot tell a moved peer from any other edit there.
- **A test beside `vite-plus-pins.test.ts`.** It would read git history and parse changesets, which `pnpm api-report` already does, and it would guard anti-slop alone.

## Consequences

- Every Vite+ bump that moves oxlint moves anti-slop's `oxlint` peer with its pins, so it ships a new release. A Consumer App moves its `oxlint`, or its `vite-plus`, with the Tool, in one commit. The move drops the oxlint the peer accepted, which makes it breaking ("Writing a changeset" in `docs/contributing/releasing.md`): the changeset bumps the minor while the version is 0.x, a major after that, and opens with **Breaking:** and the old and new peer in a code block.
- `pnpm api-report` fails a public unit whose `peerDependencies` or `peerDependenciesMeta` differ from where HEAD leaves `origin/main`, when no changeset since then names the unit. A Dependabot pull request that moves oxlint writes no changeset, so it stays red until one is added by hand. The check asks only for a changeset; the bump is up to its author.
- `@oxlint/plugins` stays an exact dependency: its `definePlugin` and `defineRule` return their input unchanged, so it need not match the oxlint that runs.
- The Tool ships the rules that are generic TypeScript or hold for any byArcadia Expo app, and registers only the ones Foundation runs. A ban that oxlint's `no-restricted-imports` or `no-restricted-properties` expresses is a config entry with a message, not a rule: it needs no plugin. A rule that names one app's paths, components or setup stays in that app. A path can be an option the app sets instead: `no-database-open-outside-client` takes the file that opens the database. Grateful Me keeps `no-alert-outside-alerts`, `no-deep-module-import`, `no-expo-ui-outside-reminder-fields`, `no-font-weight-class`, `no-process-env-outside-config` and `no-raw-mmkv-access`.
- A repository that is not an Expo app may install it, and nothing is supported for it. A plugin rule stays off until a config lists it, and a rule changes only for Consumer Apps.
- Foundation's lint loads `tools/anti-slop/src/index.ts`, so a rule edit needs no build and `prepare` builds no anti-slop. A Consumer App loads the built package.
