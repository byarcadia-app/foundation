# @byarcadia-app/catalog-check

The Gate's step that holds the pnpm catalogs and Dependabot's ignores to the repository's policy:
which versions the units and the [Starter](../../GLOSSARY.md) install, which updates may move
them, and that each published unit ships its changelog. The policy covers the whole repository, not bundling, so it has a Tool of its own.

The Tool is private and never packed: `pnpm catalog-check` runs `src/cli.ts` with Node, which strips
the types.

## Usage

```sh
pnpm catalog-check   # the check the Gate runs
```

It prints one line per breach and exits 1. It takes no argument (given one, it prints its usage and
exits 2) and writes nothing. A line it cannot parse, such as a peer range of another form than
`^x.y.z` or `>=x.y[.z]`, alone or as alternatives joined by `||`, fails it with that line, so a new form gets handled on purpose.

## What it reads

- `pnpm-workspace.yaml`: the default `catalog`, the named ones under `catalogs`, and the exclusions
  and overrides.
- The `package.json` of the root, of each Package and Tool, and of the Starter.
- `.github/dependabot.yml`.
- `node_modules/vite-plus/package.json`.

## What it checks

- The block of the `catalog` in `pnpm-workspace.yaml` that opens with "The versions of the oldest
  Expo SDK the Packages support" holds exactly the seventeen dependencies of that SDK.
- A `package.json` of the root, a Package or a Tool that lists a dependency the catalog holds takes
  it as `catalog:`.
- The Starter's `package.json` holds no version of its own: each dependency is `catalog:`,
  `catalog:<name>` or `workspace:`
  ([ADR 0022](../../docs/adr/0022-a-new-app-is-copied-from-the-starter.md)).
- A named catalog holds no dependency the default catalog holds, and no other version than the root,
  a Package or a Tool pins the dependency at. A dependency only the Starter uses may stay in it.
- `tools/bundle-check` lists each peer of a public Package as `catalog:`, so Metro bundles the
  version the Package's tests run ([`bundle-check`](../bundle-check/README.md#the-fixture)).
- `.github/dependabot.yml` ignores the updates that move the seventeen off the oldest Expo SDK:
  every update for an exact pin and for `expo-router`, whose later patches ask for a newer
  `@expo/ui` than `expo-widgets` takes, major and minor for the rest.
- It ignores major and minor updates of `expo-*` and `@expo/*`, so the Expo SDK's modules that the
  Starter installs stay on that SDK, and every update of `babel-preset-expo`, whose later patches
  ask for a newer `expo-widgets`.
- Each catalog version lies in every peer range of a Package or Tool that names it.
- No Package lists `analytics`, `error-reporting` or `storage` in `dependencies` or
  `peerDependencies` ([ADR 0007](../../docs/adr/0007-the-consumer-app-owns-every-vendor-sdk.md)).
- The `files` of each public Package and Tool lists `CHANGELOG.md`, so an app reads the breaks of a
  bump in `node_modules`.
- Every version in the manifest of the root, a Package or a Tool is exact, `workspace:` or
  `catalog:`, and every version in a named catalog is exact.
- A pin that follows Vite+ is the version the installed `vite-plus` depends on. A pin follows Vite+
  when it names one of the `dependencies` of `node_modules/vite-plus/package.json`: an entry of any
  catalog, or a dependency, dev dependency or peer of a manifest. The check drops the `=` that
  vite-plus writes before an exact version. A catalog `vite-plus` other than the installed one fails
  first, and asks for `pnpm install`.
- Every entry of `minimumReleaseAgeExclude`, `trustPolicyExclude` and `overrides` in
  `pnpm-workspace.yaml` has a comment above it, or above its key when it is the key's first.
