# Commands

## Requirements

Node 24.11 or later and pnpm 12 (the exact version is pinned in `packageManager`). The toolchain is
Vite+: one `vite-plus` dependency brings the formatter, linter, type checker, test runner and
packer, configured in the root `vite.config.ts`.

## Scripts

| command                  | what it does                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm check`             | the [Gate](../../GLOSSARY.md), `dw-sdlc gate`; [The Gate](#the-gate) lists its Steps and Checks                                                                                                                                                                                                                                                                                                                                               |
| `pnpm lint`              | type-aware rules and the type check, with anti-slop's source; `lint:fix`                                                                                                                                                                                                                                                                                                                                                                      |
| `pnpm format`            | format check; `format:fix` writes                                                                                                                                                                                                                                                                                                                                                                                                             |
| `pnpm test`              | one test project per Package and per Tool                                                                                                                                                                                                                                                                                                                                                                                                     |
| `pnpm build`             | `vp pack` per Package and per packed Tool: ESM + `.d.ts`, `exports` written, publint checked                                                                                                                                                                                                                                                                                                                                                  |
| `pnpm changeset`         | record a change a Consumer App can observe; `changeset:version` applies the changesets and formats, as the version pull request does                                                                                                                                                                                                                                                                                                          |
| `pnpm api-report`        | a changed [API report](releasing.md#the-api-report) or a moved peer has a changeset, and a breaking one opens with **Breaking:**; `--update` first writes each report from its build                                                                                                                                                                                                                                                          |
| `pnpm bundle-check`      | Metro bundles the packed tarball of every public Package for iOS, in an Expo app that installs `expo` and their peers only; after `pnpm build`; the release and some pull requests run it, the Gate does not                                                                                                                                                                                                                                  |
| `pnpm bundle-check:test` | the tests of `bundle-check` that run Metro; the release runs them, the Gate does not                                                                                                                                                                                                                                                                                                                                                          |
| `pnpm catalog-check`     | each manifest takes a catalog dependency as `catalog:`, the Starter holds no version of its own, a catalog version lies in every peer range, Dependabot keeps the oldest Expo SDK's versions, a Package lists no app-owned module, every version is exact, a pin that follows Vite+ is the version the installed `vite-plus` depends on, every override and exclusion has a reason, and each public Package and Tool ships its `CHANGELOG.md` |
| `pnpm new-app`           | start a Consumer App: `pnpm new-app <path>` copies the [Starter](../../GLOSSARY.md) of the last release into a folder beside this repository, with analytics under `--analytics`, purchases under `--payments`, and a widget or a Live Activity under `--widgets` and `--live-activity` ([`new-app`](../../tools/new-app/README.md#usage))                                                                                                    |
| `pnpm new-app:check`     | make an app with no option and one with every option from the Starter of `HEAD`, its Packages and Tools packed, and run each app's peers check, first commit and Gate; some pull requests run it, the Gate does not ([`new-app`](../../tools/new-app/README.md#the-check-of-a-pull-request))                                                                                                                                                  |
| `pnpm new-package`       | start a Package from the template: `pnpm new-package <name>` copies `templates/package/` into `packages/<name>/` and adds its Primitives                                                                                                                                                                                                                                                                                                      |
| `pnpm references:sync`   | bring each repository `.ai/references.json` lists to its ref; the sdlc plugin runs the same Sync at session start                                                                                                                                                                                                                                                                                                                             |
| `pnpm references:setup`  | write the Router, its table from `.ai/references.json` and the ignore rules; `--check` fails when one would change                                                                                                                                                                                                                                                                                                                            |

## Install

`pnpm install` builds `oxlint-config`. Lint loads its preset as a Consumer App does, and the root
lint config spreads its `importBans()` and `propertyBans()`, so the bans' messages live only in
`tools/oxlint-config/src/bans.ts`. Each import resolves to `dist`. Lint loads anti-slop from its
TypeScript source, so a rule edit reaches lint with no build. `pnpm install` also installs a
pre-commit hook that formats, lints and type-checks the staged files. An edit to `oxlint-config`'s
`src/` reaches the hook and the editor after `pnpm build`, and the Gate after its first Step.

Vite+ leaves an existing `core.hooksPath` alone, and that setting is shared by every worktree of a
clone, so a clone where another hook manager set it gets no hook until
`git config --unset core.hooksPath && pnpm install`.

## Tests

Each project sets `isolate: false` in its `vite.config.ts`: a worker runs several of the project's
test files and evaluates a module they share once, so the run is shorter than with Vitest's default.
The next file in a worker inherits what a test file leaves behind: a value a module holds, a global,
a stubbed environment variable, fake timers. Restore what a later file would read differently;
`unstubGlobals` restores a stubbed global before each test, not after a file's last one. A new
Package takes the setting from `templates/package/`; a new Tool sets it itself, since a root
`isolate` reaches no project.

## The Gate

`pnpm check` prints one line per Step and per Check and the last 50 lines of a command that fails;
`--verbose` streams every command's output. Its Steps run in order and the first failure stops it:

1. build `oxlint-config`: the root lint config imports it from `dist`, so lint runs on its `src/`.
2. `vp check`: format, lint, type check.
3. `references:setup --check`.
4. `git grep` for a `pnpm add`, `pnpm i` or `pnpm install` of an `expo-*` module in a Package README or
   skill: an Expo SDK module installs with `pnpm expo install`, so its version follows the Consumer
   App's Expo SDK.
5. test.
6. build.
7. the [Starter](../../GLOSSARY.md), after the build because it imports the Packages from their
   `dist`: `generate:types`, `format`, `lint`, `typecheck` and `test`, each a Step of its own. They
   run on the Starter's own `oxlint.config.mts`, `.oxfmtrc.json`, `tsconfig.json` and
   `vitest.config.mts`, as in a Consumer App, so `vp check` and `vp test` leave `starter/` out.
8. `pnpm peers check`: every installed peer satisfies its range, so a Package that moves a peer the
   Starter installs fails here.
9. `api-report --update`.
10. `catalog-check`.

A pull request that changes something a new app is made of also runs `pnpm new-app:check`, beside
the Gate: `.github/workflows/new-app.yaml`.

The Gate runs no Metro export. `.github/workflows/release.yaml` runs `pnpm bundle-check` and
`pnpm bundle-check:test` after the Gate and before it packs, so a failure stops the publish. A pull
request that changes `ui` or an input of the check also runs `pnpm bundle-check`, beside the Gate
([When it runs](../../tools/bundle-check/README.md#when-it-runs)).

A Step that creates, changes or deletes a file git tracks or would track fails the Gate as
[Drift](../../GLOSSARY.md), and names the file. Commit what the Step wrote: the `exports` that
`pnpm build` writes into a `package.json`, or an API report. A hand-edited API report fails this way.

Its Checks then each judge the tree:

- `agents-map`: `AGENTS.md` names `pnpm check`, stays within 10240 bytes, and every path its Task
  Router points at exists; `.agents/skills`, `skills-lock.json` and the `.claude/skills` links agree.
  Its `workspaceSkills` option lets a `.claude/skills` link lead into `packages/*/skills/*`, so a
  Package's own skill reads in foundation as it ships.
- `routed-docs`: a Task Router row or a [Primitive](../../GLOSSARY.md)'s docs reach every
  markdown doc under `docs/` but `docs/research/`.
- `markdown-refs`: relative links resolve, anchors included.
- `pinned-actions`: every `uses:` in a workflow names a full commit SHA and a `# vX.Y.Z` comment.
- `temporal-language`: docs say what is true, not what changed.
- `comment-budget`: a comment block holds at most three lines of prose.
- `disable-directives`: every `oxlint-disable*`, `eslint-disable*`, `@ts-expect-error` and
  `@ts-ignore` gives its reason: after `--` on its line, after an `@ts-` directive, or in a comment
  on the line above. `tools/anti-slop/upstream/` is exempt: it stays byte-identical to upstream.
- `decision-records`: the ADRs are numbered with no gap, and each has a title and a `status`
  ([`docs/agents/domain.md`](../agents/domain.md)).
- `markdown-budget`: each doc in `docs/agents/` stays within 6144 bytes, `GLOSSARY.md` within 8192,
  a Package README within 12288, and a Package skill's `SKILL.md` and each of its Topic files within
  24576; no markdown file has a line limit.
- `file-size-ratchet`: a file of code stays within its group's line limit: 500 for source, 2000 for
  tests. A file over it may only shrink from the count `.ai/file-size-ratchet.baseline.json`
  records; `pnpm exec dw-sdlc gate --update-baseline` tightens it.
- `skill-sections`: each README section a Package skill repeats, between
  `<!-- README.md#<anchor> -->` markers, matches the README; `pnpm exec dw-sdlc check skill-sections --write`
  writes each part ([A Package skill](adding-a-package.md#a-package-skill)).
- `primitives`: `.ai/primitives.json` names a Primitive for every file under `packages/`, `tools/`
  and `starter/` but the tests, and each path and doc anchor it names exists.
