# @byarcadia-app/scripts

## 0.1.0

### Minor Changes

- e767c6a: First release. A `bascripts` command with three subcommands that an Expo app on the stack would
  otherwise write again: `mcp setup` registers the `expo` and `astro` MCP servers with the `claude`
  CLI and skips one that is there, `skills sync` runs the app's `skills sync` for the
  `@byarcadia-app/*` skills and, in CI, first removes the skills another skill fetched, and `types`
  writes `.expo/types/router.d.ts`, `expo-env.d.ts` and `src/uniwind-types.d.ts`.
