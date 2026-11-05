# Contributing

Foundation holds the building blocks of byArcadia's Expo apps. A Package runs inside an app; a Tool
runs on Node while an app or a Package is built, linted or tested. Each one is versioned on its
own, and each one that is not private is published to npm under `@byarcadia-app/*`. [`GLOSSARY.md`](GLOSSARY.md) defines these
terms, and the [README](README.md) holds the commands.

Bug reports, fixes and documentation are welcome. Everyone who takes part follows the
[Code of Conduct](CODE_OF_CONDUCT.md). Report a vulnerability as [`SECURITY.md`](SECURITY.md) says,
never in a public issue.

## Before you start

A change starts from an issue. The
[bug and feature templates](https://github.com/byarcadia-app/foundation/issues/new/choose) ask for
what a maintainer needs to triage it, and label it `needs-triage` until a maintainer does.

Agree on the change in its issue before you write code when it:

- adds a Package or a Tool. A Package is extracted from a layer that Grateful Me, the Source App,
  runs in production, so the proposal names that layer
  ([ADR 0006](docs/adr/0006-apps-reuse-code-through-packages.md)).
- adds a dependency. Each one is pinned exactly and resolves only after it has been public for seven
  days ([ADR 0004](docs/adr/0004-dependencies-wait-seven-days-and-are-pinned-exactly.md)).
- breaks a public export, or drops a version a peer range accepts.
- loosens the Gate: a lint rule turned off, a Check exempted, a package excluded from the release-age
  gate.

## Set up

Node 24.11 or later and pnpm 12; `packageManager` in `package.json` pins the exact pnpm. Install with
pnpm only: the lockfile and the install policy in `pnpm-workspace.yaml` are pnpm's.

```sh
pnpm install
```

The install builds anti-slop and `oxlint-config`'s typed entry, which lint loads, and installs a
pre-commit hook that formats, lints and type-checks the staged files. [Commands](README.md#commands)
lists every script.

## Check a change

```sh
pnpm check
```

`pnpm check` is the Gate, and CI runs the same command on every pull request. It formats, lints and
type-checks, runs the tests, builds each Package and Tool, compares the API reports and bundles the
public Packages with Metro. Then its Checks judge the tree: links resolve, docs stay in the present
tense, comments stay short. Each failure names the file and the fix. A Step that writes a tracked
file fails the Gate as Drift, so commit the `exports` that `pnpm build` writes into a `package.json`.

`pnpm test`, `pnpm lint` and `pnpm format` each run one part of it.

## How the code is written

The [ADRs](docs/adr/) record the reasons. These are the rules a review checks first:

- The Consumer App owns each vendor SDK. A Package declares the SDK a peer and takes the configured
  client, its options or a function; it never calls the SDK's init
  ([ADR 0007](docs/adr/0007-the-consumer-app-owns-every-vendor-sdk.md)).
- A Package reports through typed callbacks: `onError`, and `onTrackEvent` typed by its
  `<Name>EventMap`. It never imports `analytics` or `error-reporting` (ADR 0007).
- What belongs to one app, such as copy, storage keys, routes or brand, is a parameter
  ([ADR 0006](docs/adr/0006-apps-reuse-code-through-packages.md)).
- A value that crosses a boundary into a Package is parsed with a zod schema
  ([ADR 0009](docs/adr/0009-foundation-parses-with-zod.md)).
- Packages ship ESM only and stay within ES2022, because apps run on Hermes
  ([ADR 0001](docs/adr/0001-packages-ship-esm-only.md),
  [ADR 0003](docs/adr/0003-es2022-is-the-ceiling.md)). Every export carries an explicit type
  ([ADR 0002](docs/adr/0002-declarations-come-from-oxc.md)).
- Code reaches a parent directory as `#src/…`, never `../`, and each relative or `#` specifier
  carries its extension.
- A test drives the unit through its public API, with fakes at the native boundary (ADR 0006). A
  bug fix carries a regression test.
- A comment says what the code cannot, in at most three lines. Docs say what is true, not what
  changed.

[Adding a Package](README.md#adding-a-package) and [Adding a Tool](README.md#adding-a-tool) walk
through a new unit.

## Commit messages

Commits follow [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/), lowercase and
imperative, scoped by the unit's name when the change stays in one:
`fix(database): keep foreign keys off while the gate migrates`. The types are `feat`, `fix`,
`docs`, `refactor`, `test`, `build`, `ci` and `chore`. The body says why.

## Changesets

A change a Consumer App can observe takes a changeset: a fix, a new export, a changed signature, a
moved peer. Docs, tests and refactors that keep behavior take none.

```sh
pnpm changeset
```

Pick the unit, its bump and a summary written for the app's developer: the changelog doubles as the
migration guide. While a unit is 0.x, a breaking change bumps the minor. Its changeset opens with
**Breaking:** and shows the code before and after
([Writing a changeset](README.md#writing-a-changeset)). A change to a public API changes the unit's
API report too: run `pnpm build && pnpm api-report --update` and commit the result
([The API report](README.md#the-api-report)).

A maintainer releases: merging the version pull request publishes to npm
([Releasing](README.md#releasing)).

## Pull requests

- One logical change, which closes its issue: `Closes #<n>` in the description.
- The [pull request template](.github/PULL_REQUEST_TEMPLATE.md) filled in: why, what changes, and
  what you ran.
- `pnpm check` passes.
- A changeset and an updated API report when the change needs them.

A maintainer reviews it and squash-merges it once CI is green.

## License

By contributing, you agree that your contribution is licensed under the [MIT License](LICENSE).
