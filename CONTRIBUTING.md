# Contributing

Foundation holds the building blocks of byArcadia's Expo apps. [`GLOSSARY.md`](GLOSSARY.md) defines
its terms: a Package runs inside an app, a Tool runs on Node while an app or a Package is built,
linted or tested. Each one is versioned on its own, and each one that is not private is published to
npm under `@byarcadia-app/*`.

Foundation is built for byArcadia's apps and shared as it is: issues are welcome and answered when
there is time. Everyone who takes part follows the
[Code of Conduct](CODE_OF_CONDUCT.md). Report a vulnerability as [`SECURITY.md`](SECURITY.md) says,
never in a public issue.

## Issues, not pull requests

Open an issue for a bug, a gap in a Package or a Tool, or an idea. Pull requests from outside the
repository are not merged: a fix worth having comes back as an issue, with the reproduction, and
lands from here.

## Before you start

A change starts from an issue. The
[bug and feature templates](https://github.com/byarcadia-app/foundation/issues/new/choose) ask for
what a maintainer needs to triage it, and label it `needs-triage` until a maintainer does.

Agree on the change in its issue before you write code when it:

- adds a Package or a Tool. A unit is extracted from code that Daylight Arc, the private Source App, runs
  in production or in its setup, build and release, so the proposal names that code
  ([ADR 0013](docs/adr/0013-daylight-arc-is-the-source-app.md)).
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

Lint, `tsconfig` and the Gate hold the mechanical rules ([`vite.config.ts`](vite.config.ts),
[the Gate](docs/contributing/commands.md#the-gate)). The reviewer reads
[`CODING_STANDARDS.md`](CODING_STANDARDS.md), with the reasons in the [ADRs](docs/adr/).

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

A maintainer's pull request carries:

- One logical change, which closes its issue: `Closes #<n>` in the description.
- The [pull request template](.github/PULL_REQUEST_TEMPLATE.md) filled in: why, what changes, and
  what you ran.
- `pnpm check` passes.
- A changeset and an updated API report when the change needs them.

It is squash-merged once CI is green.

## License

By contributing, you agree that what you contribute is licensed under the [MIT License](LICENSE).
