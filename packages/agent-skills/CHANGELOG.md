# @byarcadia-app/agent-skills

## 0.5.1

### Patch Changes

- 5c8a5de: The `byarcadia-app-app-setup` skill starts a new app with `pnpm new-app`, which copies foundation's
  Starter, and keeps only what a copy cannot do: the name and bundle id, analytics or none, the remote
  repository, the EAS project, Sentry, the keys and the App Store data, each with who does
  it. It no longer says how to write a config file, the root layout or the agent docs of an app, and
  `references/config-files.md` is gone with them. Nothing breaks: an app that is set up already runs
  none of it.
- 0239373: The `byarcadia-app-app-setup` skill has no git hooks step: the Starter holds them, and the install of
  `pnpm new-app` turns them on. A commit lints and formats the staged files, and a push runs
  `pnpm check`. Nothing breaks: an app that is set up already keeps the hooks it has.

## 0.5.0

### Minor Changes

- 9e90151: Add the `byarcadia-app-design` skill, the design rules every app shares with the Screen States each
  Board decides on, and sync `find-animation-opportunities` and `break-ui` of `emilkowalski/skills`.
  An app keeps only its exceptions in its own design rules. Nothing breaks. Run
  `pnpm dlx skills@1.10.0 sync -a claude-code -y` after the bump.

### Patch Changes

- 6d42311: The `byarcadia-app-app-setup` skill says which scope `pnpm mcp:setup` gives each MCP server: `expo`
  for the project, `astro` for the developer's account. Nothing breaks.

## 0.4.4

### Patch Changes

- fd6384a: The `byarcadia-app-app-setup` skill passes `headerShownContext` to `UiProviders` and `useScreenOptions()` to the root
  `Stack`, so a new app type-checks and draws the theme background.
- f0a8188: The README follows the outline of every Package README, with its two skills under Agent skill.

## 0.4.3

### Patch Changes

- e86df30: The `byarcadia-app-app-setup` skill keeps the config files of step 2 in `references/config-files.md`, one heading per file, so its `SKILL.md` stays within 500 lines.

## 0.4.2

### Patch Changes

- 4c56689: The `byarcadia-app-app-setup` skill installs the `mattpocock/skills` engineering skills, such as `tdd`, `to-spec`, `triage`, `writing-for-agents` and `domain-modeling`, at the commit Daylight Arc pins, before the docs skeleton that uses them. `pnpm skills:sync` does not install them.
- b48c578: The `byarcadia-app-app-setup` skill links the foundation ADRs behind the release-age excludes, the blocked `@sentry/cli` script and the migrations folder. The `ui` README and skill say that a button that opens a sheet calls `router.navigate`, never `router.push`, so a double tap opens one sheet.

## 0.4.1

### Patch Changes

- 44db052: The `byarcadia-app-app-setup` skill names the newest SDK 58 template version in place of a `sdk-58` tag the template lacks, drops the `metro.config.js` directives a fresh install reports as unused, imports Sentry from `init` as Daylight Arc does, and adds a step for the hooks, the workflows, the shared `.claude/settings.json`, the acknowledgements and the Gate a new app takes on day one, each Step with when it joins. It says which docs an app writes and which it links: a stack ADR is cited from foundation, never copied. The `database` README and the skill wire the database with the app's first table.

## 0.4.0

### Minor Changes

- 336e4e8: The `skills` field adds `animate-expo` from `emilkowalski/skills`, at the commit `apple-design` and `learn-taste` already pin. `byarcadia-app-stack-rules` plays its haptics through the app's `createHaptics`, reads Reduce Motion with `useReduceMotion`, takes its gesture springs from `springConfig`, keeps the press of a button in `pressFeedback`, and skips its greeting when a request is attached.

## 0.3.0

### Minor Changes

- 0a47fe8: The Package ships `byarcadia-app-app-setup`, a skill that sets up a new Consumer App on the stack in order: `create-expo-app` on SDK 58 and `package.json`, the config files the app keeps, the Packages and Tools pinned exactly, `oxlint.config.mts` with the Layers, `app.config.ts` and `eas.json`, the env parse in `src/config/`, the Layers of `src/`, the root layout, the `store/` data, and `pnpm mcp:setup` and `pnpm skills:sync`. It points at `dw-sdlc` for the agent side and at the `writing-for-agents` and `domain-modeling` skills for the docs skeleton.

## 0.2.1

### Patch Changes

- 1e4d86e: The npm page links to the repository's issues, where a bug or a change is reported. The release carries npm provenance: the registry shows the commit and the workflow run it was built from.

## 0.2.0

### Minor Changes

- c349496: The `skills` field adds `apple-design` and `learn-taste` from `emilkowalski/skills`, pinned to a commit. `byarcadia-app-stack-rules` writes `apple-design`'s web code with Reanimated, Gesture Handler and `@byarcadia-app/ui`, skips its greeting when a request is attached, and sends `learn-taste`'s rules into the app's design rules instead of a new `DESIGN.md`.

## 0.1.1

### Patch Changes

- c0a287c: The Package skill's description leads with its trigger. It names the Package the rules ship in.

## 0.1.0

### Minor Changes

- 2d9b932: A new Package with no runtime code. Its `skills` field pins the agent skills of the stack to a commit each: `expo-overview`, `expo-router`, `expo-ui` and `expo-upgrade` from `expo/skills`, `react-native-best-practices`, `heroui-native` and `uniwind`. It ships `byarcadia-app-stack-rules`, which says where these skills clash with an app's rules and the app's rules win. `pnpm dlx skills@1.10.0 sync -a claude-code -y` puts them all in the app's `.agents/skills/` and `.claude/skills/`.
