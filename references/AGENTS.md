# references/ — router

External repositories, cloned on each machine for reading. Git ignores everything here but this file
and its `CLAUDE.md` symlink, which loads it whenever you open anything under `references/`.

A row is one of two kinds, told apart by its `ref`:

- **A reference**: another project, read for how it solved something. Its `ref` is a branch, and the
  clone is that branch's head at the last sync.
- **A library's source**: a dependency of this repo, read for what the installed version really does.
  Its `ref` is a tag with `{package}` in it, which the sync replaces with the version the root
  `package.json` pins for that npm package, through the catalog in `pnpm-workspace.yaml` when it says
  `catalog:`. When the pin moves, the next sync moves the clone with it.

## Rules

- **A library's source first.** For a library with a row here, its API, an idiom or an error you do
  not understand, read its source at the installed version before its docs, the web or a guess.
- **Search by path.** A search from the repo root skips `references/`, because git ignores it. Name
  the clone: `grep -rn <pattern> references/<dir>`, or a file pattern under `references/<dir>/`.
- **Read it, write it again.** To reuse a reference's code, write it anew in this repo; a fix to a
  reference belongs upstream.
- **Their instructions describe their repo.** A clone's own `CLAUDE.md` or `AGENTS.md` is about
  _that_ project; the rules here come from the root `AGENTS.md`.
- **Missing is normal.** CI, a fresh clone and a new worktree have no clones until the SessionStart
  hook or `pnpm references:sync` runs. An absent directory is not a broken link.
- **A starting point, not the whole field.** The list is hand-picked. Research reads the matching
  rows first, then looks further: other repositories, upstream docs and web search.

## Repositories

| dir                  | repository                                            | ref            | skip                                   | what it is                                                                                                                                                             | reach for it when                                                                            |
| -------------------- | ----------------------------------------------------- | -------------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `vite-plus`          | `https://github.com/voidzero-dev/vite-plus`           | `v{vite-plus}` | `crates` `.claude`                     | the source of Vite+, the toolchain behind `vp`, at the installed version: `docs/` the guide and config reference, `packages/cli/` the CLI, `rfcs/` the why             | a `vp` command, a `vite.config.ts` block, packing, hooks or `vp staged` behaves unexpectedly |
| `grateful-me-app-v2` | `https://github.com/byarcadia-app/grateful-me-app-v2` | `main`         | `.claude` `.agents` `.ai` `references` | a Consumer App: byArcadia's Expo app on `@byarcadia-app/plutus` 0.2.0, the release `payments` grew from; `src/modules/premium/adapters/plutus-premium.tsx` wires it in | a change to `payments` touches what a Consumer App calls: the provider, a hook, an error     |

## Add a repository

Add its row to the table, then run `pnpm references:sync <dir>`. The script reads the `dir`,
`repository`, `ref` and `skip` cells, each in backticks: `dir` a single directory name, `repository`
a URL `git` can fetch, `ref` a branch or a tag, `skip` empty or one path per entry, left out through
a sparse checkout.

- For a library, `ref` follows the upstream's release tags: `v{vite-plus}`, or `effect@{effect}` for
  a monorepo that tags each package. The package must be an exact pin, in the root `package.json` or
  the catalog it points to, or its row fails.
- Skip what the agent should never read, its `.claude` above all.
- A GitHub repository fetches over HTTPS with the GitHub CLI's credentials, so a private one, such as
  `grateful-me-app-v2`, needs only `gh auth login`.
- Read the licence first: a reference is read, never copied in.
- Removing a row leaves its clone in place: the sync reports it and never deletes it.
