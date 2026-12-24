# @byarcadia-app/foundation

## Task Router

Match this table before researching or coding: read every row that matches.

| task                                                                                             | read                                                                                     |
| ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| what a Package, hook, rule or helper is, where it lives and which doc explains it                | `.ai/primitives.json`, or `pnpm exec dw-sdlc primitives --paths <file>`                  |
| why a rule, a choice or a constraint of this repository holds: the decision record behind it     | `docs/adr/*.md`                                                                          |
| how an agent skill files issues, applies triage labels or reads the domain docs                  | `docs/agents/*.md`                                                                       |
| what Package, Tool, Gate, Step, Check, Drift or Primitive means                                  | `GLOSSARY.md`                                                                            |
| run a command, set up the clone, read a Gate failure, what a Step or a Check judges              | `docs/contributing/commands.md`                                                          |
| add a Package: the README outline, the tested versions, the `./testing` entry, the Package skill | `docs/contributing/adding-a-package.md`                                                  |
| add a Tool, or decide when it is published                                                       | `docs/contributing/adding-a-tool.md`                                                     |
| change the Starter: what it holds, which Packages it wires, how the Gate judges it               | `docs/adr/0022-a-new-app-is-copied-from-the-starter.md`, `docs/contributing/commands.md` |
| write a changeset, update an API report, release, trusted publishing, the npm token              | `docs/contributing/releasing.md`                                                         |
| review a change, or how the code is written here                                                 | `CODING_STANDARDS.md`                                                                    |
| propose a change, a commit message, a pull request                                               | `CONTRIBUTING.md`                                                                        |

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

`pnpm check` is the [Gate](GLOSSARY.md), and CI runs it on every pull request. [`docs/contributing/commands.md`](docs/contributing/commands.md) lists its Steps and Checks.

- The Gate runs no Metro export. The release workflow runs `pnpm bundle-check` and `pnpm bundle-check:test` after the Gate and before it packs or publishes; run both after `pnpm build` to see a release's result. A pull request that changes `ui` or an input of the check runs `pnpm bundle-check` too ([when it runs](tools/bundle-check/README.md#when-it-runs)).
- Every export carries an explicit type: declarations come from Oxc through `isolatedDeclarations` ([ADR 0002](docs/adr/0002-declarations-come-from-oxc.md)).
- Commit what a Step writes, or the Gate fails it as [Drift](GLOSSARY.md): `pnpm build` rewrites the `exports` of each Package and Tool, `pnpm api-report --update` writes an API report, and `pnpm exec dw-sdlc check skill-sections --write` writes a skill part. An API report needs a changeset ([`releasing.md`](docs/contributing/releasing.md#the-api-report)).
- Dependencies are pinned exactly and must be at least 7 days old, `dw-sdlc` aside (`pnpm-workspace.yaml`, [ADR 0004](docs/adr/0004-dependencies-wait-seven-days-and-are-pinned-exactly.md)). Never lower the gate or add an exclusion without asking.
