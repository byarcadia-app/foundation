# Contributing

Foundation holds the building blocks of byArcadia's Expo apps. [`GLOSSARY.md`](GLOSSARY.md) defines
its terms: a Package runs inside an app, a Tool runs on Node while an app or a Package is built,
linted or tested. Each one is versioned on its own, and each one that is not private is published to
npm under `@byarcadia-app/*`.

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

## Set up and check

Install with pnpm only ([requirements](docs/contributing/commands.md#requirements)), then run the Gate:

```sh
pnpm install
pnpm check
```

[Commands](docs/contributing/commands.md) lists every script and what each Step and Check of the
Gate judges. [Adding a Package](docs/contributing/adding-a-package.md) and
[Adding a Tool](docs/contributing/adding-a-tool.md) walk through a new unit.

## How the code is written

The [ADRs](docs/adr/) record the reasons. These are the rules a review checks first:

- The Consumer App owns each vendor SDK. A Package declares the SDK a peer and takes the configured
  client, its options or a function; it never calls the SDK's init
  ([ADR 0007](docs/adr/0007-the-consumer-app-owns-every-vendor-sdk.md)).
- A Package reports through typed callbacks: `onError`, and `onTrackEvent` typed by its
  `<Name>EventMap`. It never imports `analytics` or `error-reporting`, and it settles its own
  result before it calls a callback the app passed in, so a throw from the app never changes what
  the Package returns, shows or reports as its own failure
  ([ADR 0007](docs/adr/0007-the-consumer-app-owns-every-vendor-sdk.md)).
- What belongs to one app, such as copy, storage keys, routes or brand, is a parameter
  ([ADR 0006](docs/adr/0006-apps-reuse-code-through-packages.md)).
- A value that crosses a boundary into a Package is parsed with a zod schema
  ([ADR 0009](docs/adr/0009-foundation-parses-with-zod.md)).
- A Tool parses the JSON it reads with a zod schema, as a Package does, not with a hand-written
  guard ([ADR 0009](docs/adr/0009-foundation-parses-with-zod.md)).
- A state with more than one shape is a discriminated union, never a boolean beside optional fields
  that only one shape fills.
- A type guard checks every field its predicate claims, so what it narrows to is what it found.
- An id that crosses a boundary takes a branded type, made only by a guard, a parse or a `// SAFETY:`
  cast.
- Packages ship ESM only and stay within ES2022, because apps run on Hermes
  ([ADR 0001](docs/adr/0001-packages-ship-esm-only.md),
  [ADR 0003](docs/adr/0003-es2022-is-the-ceiling.md)). Every export carries an explicit type
  ([ADR 0002](docs/adr/0002-declarations-come-from-oxc.md)).
- Code reaches a parent directory as `#src/…`, never `../`, and each relative or `#` specifier
  carries its extension. A sibling is imported as `./`
  ([Adding a Package](docs/contributing/adding-a-package.md#adding-a-package)).
- A test drives the unit through its public API, with fakes at the native boundary (ADR 0006). A
  bug fix carries a regression test.
- A comment says what the code cannot, in at most three lines. Docs say what is true, not what
  changed.

## Commit messages

Commits follow [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/), lowercase and
imperative, scoped by the unit's name when the change stays in one:
`fix(database): keep foreign keys off while the gate migrates`. The types are `feat`, `fix`,
`docs`, `refactor`, `test`, `build`, `ci` and `chore`. The body says why.

## Changesets

A change a Consumer App can observe takes a changeset: a fix, a new export, a changed signature, a
moved peer. Docs, tests and refactors that keep behavior take none. Run `pnpm changeset`, pick the
unit and its bump, and write the summary for the app's developer.
[Releasing](docs/contributing/releasing.md) says how to write a breaking one, what a change to the
API report needs and how a release publishes.

## Pull requests

- One logical change, which closes its issue: `Closes #<n>` in the description.
- The [pull request template](.github/PULL_REQUEST_TEMPLATE.md) filled in: why, what changes, and
  what you ran.
- `pnpm check` passes.
- A changeset and an updated API report when the change needs them.

A maintainer reviews it and squash-merges it once CI is green.

## License

By contributing, you agree that your contribution is licensed under the [MIT License](LICENSE).
