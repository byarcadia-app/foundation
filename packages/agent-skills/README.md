# @byarcadia-app/agent-skills

The agent skills every byArcadia Expo app uses, from the vendors that write them, each pinned to a
commit, and one skill of its own that says where the app's rules win. The Package holds no runtime
code: the app installs it as a dev dependency, and the `skills` CLI puts every skill in the app's
`.agents/skills/` and `.claude/skills/`.

## Install

```bash
pnpm add -D @byarcadia-app/agent-skills
```

## Peers

The Package has no peer dependencies.

## Setup

Install the Package, then sync the skills once, and again after the Package is bumped:

```bash
pnpm dlx skills@1.10.0 sync -a claude-code -y
```

`sync` reads the `skills` field of the Package's `package.json`, fetches each skill at the commit
named there into `.agents/skills/`, links the Package's own skill from `node_modules` beside them,
links every one into `.claude/skills/`, and records them all, with their commits, in the app's
`skills-lock.json`.

The `skills` field names:

| source                         | skills                                                    |
| ------------------------------ | --------------------------------------------------------- |
| `expo/skills`                  | `expo-overview`, `expo-router`, `expo-ui`, `expo-upgrade` |
| `software-mansion-labs/skills` | `react-native-best-practices`                             |
| `heroui-inc/heroui`            | `heroui-native`                                           |
| `uni-stack/uniwind`            | `uniwind`                                                 |
| `emilkowalski/skills`          | `apple-design`, `learn-taste`                             |

Each entry pins a full 40-character commit SHA as its `ref`, so every app that installs one version
of the Package gets the same skills. A bump of the Package moves them. A `ref` is a commit at least
seven days old, as a dependency is ([ADR 0004](../../docs/adr/0004-dependencies-wait-seven-days-and-are-pinned-exactly.md)).

A skill joins the field when every byArcadia app uses it and a rule of `byarcadia-app-stack-rules`
must win over it. A skill one app uses, or one that needs no rule over it, the app adds itself.

## byarcadia-app-stack-rules

The Package's own skill, `skills/byarcadia-app-stack-rules/`. The vendors write for any app; where
their advice clashes with this one's, the rules win:

- `pnpm` and `pnpm dlx`, never `npm`, `npx`, `yarn` or `bun`;
- Uniwind's `className`, never `StyleSheet` or NativeWind;
- an agent never runs Metro or `expo run:ios` in the foreground;
- `apple-design`'s web code is written with Reanimated, Gesture Handler and `@byarcadia-app/ui`;
- `learn-taste` writes into the app's design rules, never a new `DESIGN.md`;
- an agent never sends a skill's feedback to its vendor;
- a skill's advice to start in Expo Go is skipped.

## Errors

The Package throws nothing: it holds no code. A `sync` that cannot fetch a commit says so and leaves
the skills it had.

## Testing

The Package needs no fakes: it holds no code. The Gate's `skill-sections` and `agents-map` Checks
read its skill.

## Agent skill

The Package ships `skills/byarcadia-app-stack-rules/`, beside `CHANGELOG.md`, and the `skills` field
above. Sync both with the command in [Setup](#setup).

## Source

The Package is new to Foundation and holds no code read from a Source App.

## License

MIT
