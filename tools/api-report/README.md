# @byarcadia-app/api-report

The Gate's step that writes each public Package's and Tool's API report from its build, and
asks for a changeset when the report or the unit's peers change. The Gate's Drift fails a report
that was out of date.
[The API report](../../docs/contributing/releasing.md#the-api-report) says what the report is and when the step fails.

The Tool is private and never packed: `pnpm api-report` runs `src/cli.ts` with Node, which strips
the types. It reads the workspace's units from `packages/*` and `tools/*`.

## Usage

```sh
pnpm build
pnpm api-report --update   # the step the Gate runs: write each report, remove one a unit should not keep, then check the changesets
pnpm api-report            # the changeset check alone
```

The changeset check compares each build's declarations and each public unit's `peerDependencies` and
`peerDependenciesMeta` with those at `git merge-base HEAD origin/main`, so it needs that history:
CI checks out with `fetch-depth: 0`. A changeset counts for a unit when its frontmatter
gives the unit a `major`, `minor` or `patch` bump and the file was added or edited since that
commit. A frontmatter line it cannot read fails the check, so no release goes unseen.

A changeset that is a `major` bump or contains `**Breaking:**` opens with it, in every changeset under
`.changeset/`, not only those since the base. A 0.x changelog files a breaking change under Minor
Changes, so the opening paragraph is what marks it.
