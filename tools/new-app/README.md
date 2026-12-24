# @byarcadia-app/new-app

The command a new Consumer App starts from. It copies [the Starter](../../GLOSSARY.md) of the last
release into a new folder, with the app's own name and bundle id and the published versions
([ADR 0022](../../docs/adr/0022-a-new-app-is-copied-from-the-starter.md)). A second command makes
such an app from the Starter of a pull request and runs its Gate.

The Tool is private and never packed: the root's scripts run its `src` with Node, which strips the
types.

## Usage

```sh
pnpm new-app <path> [--name <display name>] [--bundle-id <id>]
pnpm new-app ../daylight-arc   # "Daylight Arc", com.byarcadia.daylightarc
```

`<path>` is a folder that does not exist, outside this repository. Its name is the app's: lowercase
words of letters and digits joined by single hyphens, the first opening with a letter. The display
name defaults to those words with capitals, at most 30 characters, and the bundle id to
`com.byarcadia.` with the words joined.

The command checks the name, the bundle id and the path first, and reads all it needs before it
writes, so a refusal writes no app. Its steps:

1. fetch the tags of `origin`, take the release with the newest commit among the `@byarcadia-app/*`
   tags, and name it. A release that holds no `starter/` stops the command.
2. copy the files git holds under `starter/` at that release, and write the published version of
   each Package and Tool in place of `workspace:`, and the release's catalog version in place of
   `catalog:`. Add `@byarcadia-app/agent-skills` and the `skills` CLI, which the skills sync needs,
   unless the Starter lists them.
3. write the app's name, display name and bundle id in place of `starter`, `Starter` and
   `com.byarcadia.starter`, in every text file but the synced skills and `skills-lock.json`. An
   address, "the Starter" and the folder `starter/` name Foundation's, and stay.
4. write `packageManager` and a `pnpm-workspace.yaml` of the app's own, from
   [`template/pnpm-workspace.yaml`](template/pnpm-workspace.yaml): the supply-chain settings, no
   pnpm link of a Package's skill, and `react-dom` and `@react-native/metro-config` held to the
   app's React and React Native. Add the Packages' linked skills to `.gitignore`.
5. start a local git repository, with no commit and no remote.
6. run, in the app, `pnpm install`, `pnpm run format:fix`, `pnpm exec bascripts skills sync` and
   `pnpm exec bascripts mcp setup`, and print each one that did not finish as the command that runs
   it again, with exit code 1. After a failed install none of the others runs.

The command creates no account, record, key or remote repository. `mcp setup` registers the stack's
MCP servers with `claude` on this machine.

## The check of a pull request

```sh
pnpm new-app:check [--since <ref>]
```

It builds, packs each public Package and Tool the app is made of, makes an app from the Starter of
`HEAD` that installs those tarballs, installs it, syncs its skills and runs its Gate: `dw-sdlc gate`
when the app holds `.ai/agentic.config.json`, else the Starter's `generate:types`, `format`, `lint`,
`typecheck` and `test` scripts and `pnpm peers check`. It registers no MCP server, and removes the
app. It reads commits, so an uncommitted edit of the Starter stays out.

`.github/workflows/new-app.yaml` runs it on a pull request that is no draft. With `--since`, it
does nothing unless `HEAD` changes, since it left that ref, something the app is made of: the
Starter, this Tool, each unit the Starter installs with the workspace units that one lists, the
build config, the root `package.json`, the pnpm catalog or lockfile, or that workflow. Its check is
not required to merge.

The packed Packages stand in for the published ones, so a pull request that breaks a Package and
fixes the Starter passes before the release.
