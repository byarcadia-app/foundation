# Gate

`pnpm check` is `dw-sdlc gate`: the Steps of `gate.steps` in `.ai/agentic.config.json` in order, then the Checks of `gate.checks`. A Step that changes a file git tracks or would track fails as Drift: commit what it wrote. Read this before you add a Step or a Check, and when CI is red.

- A Step joins once what it checks exists, so the Gate never passes over an empty folder: `drizzle-kit check` comes with the first table (`docs/agents/database.md`), the checks of store data as `references/store-data.md` of the `byarcadia-app-release` skill says.
- `pnpm acknowledgements:check` fails until `assets/acknowledgements/licences.json` holds what the app ships: run `pnpm acknowledgements` after the first install and after a dependency change, and commit the list. A direct dependency that does not ship goes into `unshipped` of `project.json` beside it. A package that ships no licence text takes the standard one, `standard/<SPDX id>.txt` there.
- `pnpm skills:sync` links each skill of `.agents/skills/` into `.claude/skills/`, where Claude Code reads it, and writes `skills-lock.json` and the stack's skills. Commit the links with the skills: the `agents-map` Check fails a skill without one, and `pnpm install` in a clone makes them.
- A test covers pure logic that earns it; screens, providers, wiring and routes have none. It lives beside its code as `*.test.ts` under `src/`.

## Git hooks

`pnpm install` in a clone turns on the hooks of `.husky/` and writes the generated declarations that their lint reads.

| hook         | runs                                                                                      |
| ------------ | ----------------------------------------------------------------------------------------- |
| `pre-commit` | `lint-staged`: `.lintstagedrc.js` lints and formats the staged files and stages the fixes |
| `pre-push`   | `pnpm check`, so a red Gate stays on the machine                                          |

In `pre-commit`, oxlint and oxfmt each leave out what their own config ignores, and no types are checked: `pnpm check` does that.

## CI

| workflow                    | runs                                                                                                           |
| --------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `quality-gate.yaml`         | `pnpm check` and a secrets scan on a ready pull request and on a dispatched run; `pnpm check` on a direct push |
| `secrets-scan-on-push.yaml` | a secrets scan of a direct push to `main`, the whole history on the first; fails on commits it cannot read     |
| `security-audit.yaml`       | `pnpm audit`, every Monday and by hand                                                                         |
| `acknowledgements.yaml`     | on a Dependabot npm pull request, writes the licence list, the lock and the skills                             |

Dependabot groups the weekly bumps and leaves what the Expo SDK pins to `pnpm expo install`. Squash-merge a bump. When its branch must move, comment `@dependabot recreate`, not `rebase`: the commit of the list is written again. That commit carries `[skip ci]`, so the repository's `squash_merge_commit_message` stays `PR_BODY`, as the app's setup leaves it: with the commit messages in it, a squash merge starts no push workflow on `main`, the secrets scan included.
