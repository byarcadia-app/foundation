# @byarcadia-app/agent-skills

The agent skills every byArcadia Expo app uses, from the vendors that write them, each pinned to a
commit, and three skills of its own: one holds the design rules every app shares, one says where the
app's rules win over a vendor's, and one sets up a new app on the stack. The Package holds no runtime code: the app installs it as a dev dependency, and the
`skills` CLI puts every skill in the app's `.agents/skills/` and `.claude/skills/`.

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
named there into `.agents/skills/`, links the Package's own skills from `node_modules` beside them,
links every one into `.claude/skills/`, and records them all, with their commits, in the app's
`skills-lock.json`.

The `skills` field names:

| source                         | skills                                                                                    |
| ------------------------------ | ----------------------------------------------------------------------------------------- |
| `expo/skills`                  | `expo-overview`, `expo-router`, `expo-ui`, `expo-upgrade`                                 |
| `software-mansion-labs/skills` | `react-native-best-practices`                                                             |
| `heroui-inc/heroui`            | `heroui-native`                                                                           |
| `uni-stack/uniwind`            | `uniwind`                                                                                 |
| `emilkowalski/skills`          | `animate-expo`, `apple-design`, `break-ui`, `find-animation-opportunities`, `learn-taste` |

Each entry pins a full 40-character commit SHA as its `ref`, so every app that installs one version
of the Package gets the same skills. A bump of the Package moves them. A `ref` is a commit at least
seven days old, as a dependency is ([ADR 0004](../../docs/adr/0004-dependencies-wait-seven-days-and-are-pinned-exactly.md)).

A skill joins the field when every byArcadia app uses it and a rule of `byarcadia-app-stack-rules`
must win over it. A skill one app uses, or one that needs no rule over it, the app adds itself.

## Exports

The Package has no exports: it holds no code.

## Errors

The Package throws nothing: it holds no code. A `sync` that cannot fetch a commit says so and leaves
the skills it had.

## Testing

The Package needs no fakes: it holds no code. The Gate's `skill-sections` Check reads its skills,
and its `agents-map` Check reads the links to them.

## Agent skill

The Package ships `skills/byarcadia-app-design/`, `skills/byarcadia-app-stack-rules/` and
`skills/byarcadia-app-app-setup/`, beside `CHANGELOG.md`, and the `skills` field above. Sync them with the command in [Setup](#setup).

### byarcadia-app-design

The design rules every Consumer App shares, `skills/byarcadia-app-design/`, for the agent that draws
a Board or builds a screen:

- the Screen States, and the decision each Board takes on every one;
- interaction, scroll, headers and spacing, sheets, settings, the paywall, illustration and motion,
  words on a screen, charts and printed pages;
- where a correction of the dev goes: a Foundation issue labelled `needs-triage` when it holds for
  every app, the app's own design rules when it holds for one.

An app keeps only its exceptions, in its own design rules, and those win. The skill links to
`apple-design`, `animate-expo`, `find-animation-opportunities` and `learn-taste` rather than
repeating them.

### byarcadia-app-stack-rules

The rules over the vendor skills, `skills/byarcadia-app-stack-rules/`. The vendors write for any app; where
their advice clashes with this one's, the rules win:

- `pnpm` and `pnpm dlx`, never `npm`, `npx`, `yarn` or `bun`;
- Uniwind's `className`, never `StyleSheet` or NativeWind;
- an agent never runs Metro or `expo run:ios` in the foreground;
- `apple-design`'s web code is written with Reanimated, Gesture Handler and `@byarcadia-app/ui`;
- `animate-expo` plays haptics, Reduce Motion, springs and the press of a button through
  `@byarcadia-app/ui`;
- `find-animation-opportunities` hunts in React Native, not in web code;
- `break-ui` gives its data catalogue, not its CSS;
- `learn-taste` writes into the app's design rules, never a new `DESIGN.md`;
- an agent never sends a skill's feedback to its vendor;
- a skill's advice to start in Expo Go is skipped.

### byarcadia-app-app-setup

The Package's skill for a new Consumer App, `skills/byarcadia-app-app-setup/`. There is no starter
repository and no generator ([ADR 0013](../../docs/adr/0013-daylight-arc-is-the-source-app.md)):
the skill holds the order of the setup and what each step writes, with short fragments, and names
the file of Daylight Arc, the Source App, to read for a long one.

It runs from `create-expo-app` on Expo SDK 58 through the config files, the Packages and Tools,
the Layers of `src/` ([ADR 0012](../../docs/adr/0012-consumer-apps-lay-out-src-in-layers.md)), the
root layout and the `store/` data, to `pnpm mcp:setup`, `pnpm skills:sync`, the repository's
hooks and workflows, and the Gate a new app takes on day one.

The agent side, the agentic config, the Gate, the References and the `.claude` rules, is
`dw-sdlc setup` and `dw-sdlc references setup`; the docs skeleton, `AGENTS.md`, `GLOSSARY.md` and
`docs/adr/`, is the `writing-for-agents` and `domain-modeling` skills. The skill points at them and
holds none of it. It does hold one command: the install of the `mattpocock/skills` engineering
skills at a pinned commit, since the app adds them itself. Each Package's setup stays in that Package's skill.

## Source

The Package is new to Foundation and holds no code read from a Source App.

## License

MIT
