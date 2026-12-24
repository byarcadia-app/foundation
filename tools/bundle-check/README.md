# @byarcadia-app/bundle-check

The check that bundles the public Packages with Metro, as a Consumer App's build does. The tests
run each Package on Node against fakes at the native boundary, so they never see how Metro resolves
what npm serves. This check packs each public Package and bundles the tarballs for iOS. The release
runs it, and so does a pull request that changes `ui` ([When it runs](#when-it-runs)). The Gate
does not run it.

The Tool is private and never packed: `pnpm bundle-check` runs `src/cli.ts` with Node, which strips
the types.

## Usage

```sh
pnpm build
pnpm bundle-check        # the check the release and some pull requests run
pnpm bundle-check:test   # the Tool's own tests that run Metro, which the release runs
```

`pnpm test` leaves out the tests that run Metro (`*.metro.test.ts`).

It takes no arguments: given one, it prints its usage and exits 2. It runs after the build, since
a tarball holds the `dist` the build writes. Then it:

1. packs each Package under `packages/` that is not private with `pnpm pack`, as the release packs
   it. A Package whose `exports` has no `.` entry, such as one that ships only agent skills, has
   nothing to import and is left out;
2. writes an Expo app with no screens into a temporary directory. Its entry imports the `.` entry
   of each Package and registers a root component that renders nothing;
3. unpacks each tarball into the app's `node_modules`, and links each of this Tool's
   `devDependencies` beside them, as pnpm links an app's dependencies;
4. runs `expo export --platform ios`, which bundles the app with Metro and compiles the bundle to
   Hermes bytecode. On a failure it prints Metro's output and exits 1. It removes the app either
   way.

A `./testing` entry stays out of the app: it runs on Node, in a Consumer App's tests.

## When it runs

- `.github/workflows/release.yaml` runs `pnpm bundle-check` and `pnpm bundle-check:test` after
  `pnpm check` and before it packs, so a failure stops the publish.
- `.github/workflows/bundle-check.yaml` runs `pnpm build` and `pnpm bundle-check` on a pull request
  that is no draft, beside the Gate, when the pull request changes one of its `paths`: `ui`, the
  config its build reads, this Tool and the shared code it runs (tests aside), the root
  `package.json`, the pnpm catalog or lockfile, or that workflow. Its check is not required to
  merge: a required check that a path filter skips stays pending.

## The fixture

The app installs this Tool's `devDependencies` and nothing else, bar the `workspace:` one, the
shared code the Tool runs on Node. They hold `expo` and
`react-native` at the versions of the oldest Expo SDK the Packages support
([The versions a Package is tested on](../../docs/contributing/adding-a-package.md#the-versions-a-package-is-tested-on)), and
each peer of a public Package. All come from the `catalog` of `pnpm-workspace.yaml`, as they do in
each Package that lists them, so the app bundles the version the Package's tests run.
A Package that stops being private brings its peers here: `pnpm catalog-check`, a Gate Step, fails
while a peer of a public Package is missing from the fixture or does not come from the catalog
([`catalog-check`](../catalog-check/README.md)).

The app lives outside Foundation, so a Package resolves a module only from the app's
`node_modules`: neither Foundation's own dependencies nor the packages pnpm hoists into its store
are on that path. Metro watches Foundation's `node_modules`, where the links point. A tarball is
unpacked, not installed, so a Package's `dependencies` are not fetched: a dependency on another
public Package resolves to that Package's tarball, and any other one fails the check.

The app installs every peer side by side, so a peer one Package declares resolves for all of them.
An import its own Package does not declare fails that Package's build first (`pack.base.ts`).

## What fails it

- An `exports` target the tarball lacks, such as a file that `files` leaves out. Metro warns that
  the Package's `package.json` is invalid and falls back to its `main`. The step fails on that
  warning, so a Package whose `main` resolves fails too.
- An import of a module the fixture does not install: a peer missing from this Tool's
  `devDependencies`, or a module Foundation installs for its own tests only.
- An import of a Node builtin, such as `node:fs`, which Metro does not resolve for an app.
