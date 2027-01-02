# Starter

An iOS Consumer App of byArcadia's `@byarcadia-app/*` Packages: Expo Router, React Native, HeroUI Native with Uniwind, Drizzle on expo-sqlite, MMKV, TanStack Query, i18next (en, de, pl) and Sentry. pnpm, oxlint, oxfmt, vitest and strict TypeScript. `@/*` is `src/*`, laid out in the Layers that `src/AGENTS.md` maps. The app has no feature yet: one empty screen.

## Commands

| command                            | does                                                                                                                      |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `pnpm check`                       | the Gate, green before every push (`docs/agents/gate.md`)                                                                 |
| `pnpm ios`                         | builds the development variant and stays alive as Metro: run it in the background                                         |
| `pnpm ios --no-bundler`            | builds, installs and returns                                                                                              |
| `pnpm start`                       | Metro for the development client, in the background                                                                       |
| `pnpm lint:fix`, `pnpm format:fix` | write what lint and the formatter can fix                                                                                 |
| `pnpm acknowledgements`            | writes the licence list of what the release app ships                                                                     |
| `pnpm skills:sync`                 | syncs the Packages' and the stack's agent skills and links every skill for Claude Code; `pnpm install` in a clone runs it |
| `pnpm mcp:setup`                   | registers the Expo MCP server on this machine, once                                                                       |

`pnpm install` in a clone turns on the git hooks of `.husky/`: a commit lints and formats the staged files, and a push runs `pnpm check` (`docs/agents/gate.md`).

Env keys are optional: copy `.env.example` to `.env.local`. Only `src/config/` reads them.

`.mcp.json` declares the `applyra` MCP server, for keyword research. It reads `APPLYRA_API_KEY` from your shell: the key goes into no file.

## Task Router

Match this table before researching or coding: read every row that matches.

| task                                                                                   | read                                                                                    |
| -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| what a term of this app means                                                          | `GLOSSARY.md`                                                                           |
| plan a change; which source wins; where a piece of knowledge belongs                   | `docs/agents/workflow.md`                                                               |
| build or change a screen: what it does and its Screen States                           | `docs/product/spec/README.md`, `docs/product/spec/`                                     |
| before you write a text: a screen, a permission, the listing, a review note; the voice | the `byarcadia-app-copy` skill, `docs/product/message.md`                               |
| how a screen looks; import or publish a Board                                          | `docs/design/README.md`                                                                 |
| draw a Board or build a screen: the design rules                                       | `docs/design/rules.md`                                                                  |
| why the app looks as it does: its direction; draw a Board, the offer or a store image  | `docs/design/direction.md`, the `byarcadia-app-design` skill                            |
| why a rule, a choice or a constraint holds: the decision record                        | `docs/adr/README.md`, `docs/adr/`                                                       |
| where a new file goes in `src/`, what a Layer imports, a `no-restricted-imports` error | `src/AGENTS.md`                                                                         |
| which Primitive owns a file and the docs to read before you change it                  | `.ai/primitives.json`                                                                   |
| add the first table, change the schema, add a query                                    | `docs/agents/database.md`                                                               |
| add a Step or a Check, fix a failing one, CI, a Dependabot bump, a failing git hook    | `docs/agents/gate.md`                                                                   |
| open the app on a simulator, drive it, screenshot it or record a flow                  | `docs/agents/simulator.md`                                                              |
| file or triage an issue; how the engineering skills read the domain docs               | `docs/agents/issue-tracker.md`, `docs/agents/triage-labels.md`, `docs/agents/domain.md` |
| wire or use an `@byarcadia-app/*` Package                                              | its skill, `byarcadia-app-<name>`                                                       |
| follow the advice of a third-party skill                                               | the `byarcadia-app-stack-rules` skill                                                   |
| how foundation builds a Package or decides a stack rule                                | `references/AGENTS.md`                                                                  |

## Rules

- A gap or a bug in an `@byarcadia-app/*` Package is filed in `byarcadia-app/foundation`, and the app waits for the fix: no cast, wrapper or copy of the Package's code stands in for it. Foundation is public: name no app and none of its data there.
- An Expo SDK module installs with `pnpm expo install`, any other dependency with `pnpm add -E`.
- A red Gate is fixed, never skipped.
- A long run, such as a build or Metro, starts once in the background and is waited for.
- A change is done when a command's output, a test result or a screenshot shows it.

## Agent skills

### Issue tracker

GitHub Issues of this repository, through `gh`. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the root. See `docs/agents/domain.md`.
