# @byarcadia-app/api-report

The Gate's step that keeps each public Package's and Tool's API report in step with its build, and
asks for a changeset when the report or the unit's peers change.
[The API report](../../docs/contributing/releasing.md#the-api-report) says what the report is and when the step fails.

The Tool is private and never packed: `pnpm api-report` runs `src/cli.ts` with Node, which strips
the types. It reads the workspace's units from `packages/*` and `tools/*`.

## Usage

```sh
pnpm build
pnpm api-report            # the check the Gate runs
pnpm api-report --update   # write each report, remove one a unit should not keep
```

The check compares each report and each public unit's `peerDependencies` and
`peerDependenciesMeta` with those at `git merge-base HEAD origin/main`, so it needs that history:
CI checks out with `fetch-depth: 0`. A changeset counts for a unit when its frontmatter
gives the unit a `major`, `minor` or `patch` bump and the file was added or edited since that
commit. A frontmatter line it cannot read fails the check, so no release goes unseen.
