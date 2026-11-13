# Commands

## Requirements

Node 24.11 or later and pnpm 12 (the exact version is pinned in `packageManager`). The toolchain is
Vite+: one `vite-plus` dependency brings the formatter, linter, type checker, test runner and
packer, configured in the root `vite.config.ts`.

## Scripts

| command                  | what it does                                                                                                                                                                           |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm check`             | the [Gate](../../GLOSSARY.md), `dw-sdlc gate`; [The Gate](#the-gate) lists its Steps and Checks                                                                                        |
| `pnpm lint`              | type-aware rules and the type check, with anti-slop's source; `lint:fix`                                                                                                               |
| `pnpm format`            | format check; `format:fix` writes                                                                                                                                                      |
| `pnpm test`              | one test project per Package and per Tool                                                                                                                                              |
| `pnpm build`             | `vp pack` per Package and per packed Tool: ESM + `.d.ts`, `exports` written, publint checked                                                                                           |
| `pnpm changeset`         | record a change a Consumer App can observe; `changeset:version` applies the changesets and formats, as the version pull request does                                                   |
| `pnpm api-report`        | each public Package's and Tool's [API report](releasing.md#the-api-report) matches its build, and a changed one or a moved peer has a changeset; `--update` writes them                |
| `pnpm bundle-check`      | Metro bundles the packed tarball of every public Package for iOS, in an Expo app that installs `expo` and their peers only; after `pnpm build`; the release runs it, the Gate does not |
| `pnpm bundle-check:test` | the tests of `bundle-check` that run Metro; the release runs them, the Gate does not                                                                                                   |
| `pnpm catalog-check`     | each manifest takes a catalog dependency as `catalog:`, a catalog version lies in every peer range, and Dependabot keeps the oldest Expo SDK's versions                                |
| `pnpm skill-sections`    | each README section a Package's agent skill repeats matches the README; `--update` writes them                                                                                         |
| `pnpm install-commands`  | a Package's README and skills install each `expo-*` module with `pnpm expo install`, never `pnpm add`                                                                                  |
| `pnpm new-package`       | start a Package from the template: `pnpm new-package <name>` copies `templates/package/` into `packages/<name>/` and adds its Primitive                                                |
| `pnpm references:sync`   | bring each repository `.ai/references.json` lists to its ref; the sdlc plugin runs the same Sync at session start                                                                      |
| `pnpm references:setup`  | write the Router, its table from `.ai/references.json` and the ignore rules; `--check` fails when one would change                                                                     |

## Install

`pnpm install` builds `oxlint-config`'s config object. Lint loads it as a Consumer App does, so it
exists before the Gate's build step. Lint loads anti-slop from its TypeScript source, so a rule edit
reaches lint with no build. `pnpm install` also installs a pre-commit hook that formats, lints and
type-checks the staged files. An edit to `oxlint-config`'s `src/index.ts` reaches lint after
`pnpm build`.

Vite+ leaves an existing `core.hooksPath` alone, and that setting is shared by every worktree of a
clone, so a clone where another hook manager set it gets no hook until
`git config --unset core.hooksPath && pnpm install`.

## The Gate

`pnpm check` prints one line per Step and per Check and the last 50 lines of a command that fails;
`--verbose` streams every command's output. Its Steps run in order and the first failure stops it:

1. `vp check`: format, lint, type check.
2. `references:setup --check`.
3. `skill-sections`.
4. `install-commands`.
5. test.
6. build.
7. `api-report`.
8. `catalog-check`.

The Gate runs no Metro export. `.github/workflows/release.yaml` runs `pnpm bundle-check` and
`pnpm bundle-check:test` after the Gate and before it packs, so a failure stops the publish.

A Step that creates, changes or deletes a file git tracks or would track fails the Gate as
[Drift](../../GLOSSARY.md). Commit what the Step wrote: the `exports` that `pnpm build` writes
into a `package.json`, or an API report.

Its Checks then each judge the tree:

- `agents-map`: `AGENTS.md` names `pnpm check`, stays within 10240 bytes, and every path its Task
  Router points at exists; `.agents/skills`, `skills-lock.json` and the `.claude/skills` links agree.
- `routed-docs`: a Task Router row or a [Primitive](../../GLOSSARY.md)'s docs reach every
  markdown doc under `docs/` but `docs/research/`.
- `markdown-refs`: relative links resolve, anchors included.
- `temporal-language`: docs say what is true, not what changed.
- `comment-budget`: a comment block holds at most three lines of prose.
- `disable-directives`: every `oxlint-disable*`, `eslint-disable*`, `@ts-expect-error` and
  `@ts-ignore` gives its reason: after `--` on its line, after an `@ts-` directive, or in a comment
  on the line above. `tools/anti-slop/upstream/` is exempt: it stays byte-identical to upstream.
- `decision-records`: the ADRs are numbered with no gap, and each has a title and a `status`
  ([`docs/agents/domain.md`](../agents/domain.md)).
- `markdown-budget`: each doc in `docs/agents/` stays within 6144 bytes, and `GLOSSARY.md` within
  8192; no markdown file has a line limit.
- `file-size-ratchet`: a file of code stays within its group's line limit: 500 for source, 2000 for
  tests. A file over it may only shrink from the count `.ai/file-size-ratchet.baseline.json`
  records; `pnpm exec dw-sdlc gate --update-baseline` tightens it.
- `primitives`: `.ai/primitives.json` names a Primitive for every file under `packages/` and
  `tools/` but the tests, and each path and doc anchor it names exists.
