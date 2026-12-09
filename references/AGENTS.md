# references/ — router

External repositories, cloned on each machine for reading. Git ignores everything here but this file
and its `CLAUDE.md` symlink, which loads it whenever you open anything under `references/`.

Each one is an entry in `.ai/references.json`, of one of two kinds, told
apart by its `ref`:

- **A reference**: another project, read for how it solved something. Its `ref` is a branch, and the
  clone is that branch's head at the last sync.
- **A library's source**: a dependency of this repo, read for what the installed version really does.
  Its `ref` is a tag with `{package}` in it, which the sync replaces with the version the root
  `package.json` pins for that npm package, through the catalog in `pnpm-workspace.yaml` when it says
  `catalog:`. When the pin moves, the next sync moves the clone with it.

## Rules

- **A library's source first.** For a library listed here, its API, an idiom or an error you do not
  understand, read its source at the installed version before its docs, the web or a guess.
- **Search by path.** A search from the repo root skips `references/`, because git ignores it. Name
  the clone: `grep -rn <pattern> references/<dir>`, or a file pattern under `references/<dir>/`.
- **Read it, write it again.** To reuse a reference's code, write it anew in this repo; a fix to a
  reference belongs upstream.
- **Their instructions describe their repo.** A clone's own `CLAUDE.md` or `AGENTS.md` is about
  _that_ project; the rules here come from the root `AGENTS.md`.
- **Missing is normal.** CI, a fresh clone and a new worktree have no clones until a Claude Code
  session starts with the sdlc plugin enabled, or `pnpm references:sync` runs. An absent directory
  is not a broken link, and neither is a path its entry's `skip` leaves out.
- **A starting point, not the whole field.** The list is hand-picked. Research reads the matching
  entries first, then looks further: other repositories, upstream docs and web search.

## Repositories

The setup writes this table from `.ai/references.json`, so edit the file, never the table. The file
also holds what each one is, its repository, its ref and the paths its clone skips.
`/sdlc-references-add <repository>` adds one: it reads the licence, picks the ref and the paths to
skip, writes the entry, rewrites the table and syncs the clone.

<!-- references:start — written from .ai/references.json by the setup; edit the file -->

| dir                  | reach for it when                                                                                                                       |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `vite-plus`          | a `vp` command, a `vite.config.ts` block, packing, hooks or `vp staged` behaves unexpectedly                                            |
| `daylight-arc-app`   | a Package or a Tool is extracted, or a change needs to see how the Source App calls a Package or a Tool                                 |
| `grateful-me-app-v2` | a Package's `## Source` names a Grateful Me commit, or a change to `payments` touches what an app calls: the provider, a hook, an error |
| `heroui-native`      | a component of `ui` renders a HeroUI component, reads a theme colour, or a class loses to HeroUI's own CSS                              |

<!-- references:end -->
