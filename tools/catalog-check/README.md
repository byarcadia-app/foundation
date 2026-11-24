# @byarcadia-app/catalog-check

The Gate's step that holds the pnpm catalog and Dependabot's ignores to the repository's policy:
which versions the units install, and which updates may move them. The policy covers the whole
repository, not bundling, so it has a Tool of its own.

The Tool is private and never packed: `pnpm catalog-check` runs `src/cli.ts` with Node, which strips
the types.

## Usage

```sh
pnpm catalog-check   # the check the Gate runs
```

It prints one line per breach and exits 1. It takes no argument (given one, it prints its usage and
exits 2) and writes nothing. A line it cannot parse, such as a peer range of another form than
`^x.y.z` or `>=x.y[.z]`, alone or as alternatives joined by `||`, fails it with that line, so a new form gets handled on purpose.

## What it checks

- The block of the `catalog` in `pnpm-workspace.yaml` that opens with "The versions of the oldest
  Expo SDK the Packages support" holds exactly the seventeen dependencies of that SDK.
- A `package.json` that lists a dependency the catalog holds takes it as `catalog:`.
- `tools/bundle-check` lists each peer of a public Package as `catalog:`, so Metro bundles the
  version the Package's tests run ([`bundle-check`](../bundle-check/README.md#the-fixture)).
- `.github/dependabot.yml` ignores the updates that move the seventeen off the oldest Expo SDK:
  every update for an exact pin, major and minor for the rest.
- Each catalog version lies in every peer range of a Package or Tool that names it.
- No Package lists `analytics`, `error-reporting` or `storage` in `dependencies` or
  `peerDependencies` ([ADR 0007](../../docs/adr/0007-the-consumer-app-owns-every-vendor-sdk.md)).
- Every version in a manifest is exact, `workspace:` or `catalog:`.
- A pin that follows Vite+ is the version the installed `vite-plus` depends on. A pin follows Vite+
  when it names one of the `dependencies` of `node_modules/vite-plus/package.json`: a catalog entry,
  or a dependency, dev dependency or peer of a manifest. The check drops the `=` that vite-plus
  writes before an exact version. A catalog `vite-plus` other than the installed one fails first, and asks
  for `pnpm install`.
- Every entry of `minimumReleaseAgeExclude`, `trustPolicyExclude` and `overrides` in
  `pnpm-workspace.yaml` has a comment above it, or above its key when it is the key's first.
