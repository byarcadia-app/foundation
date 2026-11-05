# @byarcadia-app/foundation

## Task Router

Match this table before researching or coding: read every row that matches.

| task                                                                                         | read                                                                    |
| -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| what a Package, hook, rule or helper is, where it lives and which doc explains it            | `.ai/primitives.json`, or `pnpm exec dw-sdlc primitives --paths <file>` |
| why a rule, a choice or a constraint of this repository holds: the decision record behind it | `docs/adr/*.md`                                                         |
| how an agent skill files issues, applies triage labels or reads the domain docs              | `docs/agents/*.md`                                                      |

## Agent skills

### Issue tracker

Issues and specs live in GitHub Issues of `byarcadia-app/foundation`, managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five canonical triage roles use their default label names (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root, shared by all packages. See `docs/agents/domain.md`.

### References

`references/` holds repositories cloned for reading: library sources at the installed version, and Consumer Apps. `.ai/references.json` declares them, the sdlc plugin syncs them as a session starts, and `/sdlc-references-add <repository>` adds one. `references/AGENTS.md` holds their table and the rules for reading them. Never edit, build, lint or import from a clone.

## Commands

`pnpm check` is the Gate, `dw-sdlc gate` from the pinned `dw-sdlc` package, and CI runs it. It prints one line per Step and per Check and the last 50 lines of a command that fails; `--verbose` streams every command's output. A Step that creates, changes or deletes a file git tracks or would track fails the Gate as Drift. The `gate` key of `.ai/agentic.config.json` declares it. Its Steps run in order and the first failure stops it: `vp check` (format, lint, type check), `references:setup --check`, `skill-sections`, `install-commands`, `adr-consequences`, test, build, `api-report`, `bundle-check`. Its Checks then each judge the tree:

- `agents-map`: this file names `pnpm check`, stays within 10240 bytes, and every path its Task Router points at exists; `.agents/skills`, `skills-lock.json` and the `.claude/skills` links agree.
- `routed-docs`: a Task Router row or a Primitive's docs reach every markdown doc under `docs/` but `docs/research/`.
- `markdown-refs`: relative links resolve.
- `temporal-language`: docs say what is true, not what changed.
- `comment-budget`: a comment block holds at most three lines of prose.
- `decision-records`: the ADRs are numbered with no gap, and each has a title and a `status` (`docs/agents/domain.md`).
- `markdown-budget`: each doc in `docs/agents/` stays within 6144 bytes, and `GLOSSARY.md` within 8192; no markdown file has a line limit.
- `file-size-ratchet`: a file of code stays within its group's line limit: 500 for source, 2000 for tests. A file over it may only shrink from the count `.ai/file-size-ratchet.baseline.json` records; `pnpm exec dw-sdlc gate --update-baseline` tightens it.
- `primitives`: `.ai/primitives.json` names a Primitive for every file under `packages/` and `tools/` but the tests, and each path and doc anchor it names exists.

The other commands and the steps to add a Package or a Tool are in `README.md`.

- Every export carries an explicit type: declarations come from Oxc through `isolatedDeclarations`.
- `pnpm build` rewrites the `exports` of each Package and Tool; commit the result, or the Gate fails it as Drift.
- Each public Package and Tool with a `build` script commits its API report, the `.d.ts` its build emits, under `api-report/`. `pnpm api-report --update` writes it after `pnpm build`; a report that differs from `origin/main` needs a changeset for its unit, and so does a public unit whose peers moved.
- Dependencies are pinned exactly and must be at least 7 days old, `dw-sdlc` aside (`pnpm-workspace.yaml`). Never lower the gate or add an exclusion without asking.
