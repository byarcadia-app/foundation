# @byarcadia-app/scripts

The stack scripts of a byArcadia Expo app, one subcommand of the `bascripts` bin each: `mcp setup`
registers the stack's MCP servers with `claude`, `skills sync` installs the stack skills, and
`types` writes the declaration files the typecheck reads. Each is a script the next app would
write again.

The subcommands come from Daylight Arc's `scripts/mcp/setup.ts`, the `skills:sync` script of its
`package.json` and `scripts/generate/types.mjs`, at
[`41af109`](https://github.com/byarcadia-app/daylight-arc-app/commit/41af109). Daylight Arc installs
the Tool in place of them ([ADR 0013](../../docs/adr/0013-daylight-arc-is-the-source-app.md)).

## Setup

Install it as an exact dev dependency, and call it from the scripts of the app's `package.json`:

```sh
pnpm add -D -E @byarcadia-app/scripts
```

```json
{
  "scripts": {
    "mcp:setup": "bascripts mcp setup",
    "skills:sync": "bascripts skills sync",
    "generate:types": "bascripts types"
  }
}
```

`bascripts` works on the app in its working directory, which a `package.json` script makes the app's
root. It lists no CLI of the app as a dependency: it runs `claude` from the `PATH`, and `skills` and
`uniwind` from the app's `node_modules/.bin`, and it resolves `expo-router` from the app's root. The
app installs `skills`, `uniwind` and `expo-router` itself. A subcommand that cannot find one exits 1
and names it.

Any other subcommand, or an argument after one, prints the usage and exits 2.

## `bascripts mcp setup`

It registers the servers of the stack with the `claude` CLI on this machine, in the local scope of
the project, over http:

| server  | url                         |
| ------- | --------------------------- |
| `expo`  | `https://mcp.expo.dev/mcp`  |
| `astro` | `http://127.0.0.1:8089/mcp` |

Astro is the maintainer's App Store Optimization app ([docs](https://tryastro.app/docs/mcp/)), not
a website. It answers only while Astro.app runs with its MCP server switched on, at its default
port. The registration works without it; the server is reachable once the app runs.

For each server it runs `claude mcp get <name>` and skips a server that is already there, else
`claude mcp add --scope local --transport http <name> <url>`. It prints `<name>: registered`,
`skipped` or `failed` for each, tries every server, and exits 1 when one failed. It is safe to rerun.
It takes no arguments.

## `bascripts skills sync`

It runs `skills sync -a claude-code -y --no-frozen-lockfile --include '@byarcadia-app/*'` from the
app's `node_modules/.bin`, with `DISABLE_TELEMETRY=1`, and exits with its code. That installs the
skill of each `@byarcadia-app/*` Package the app depends on.

When the `CI` variable is set, it first removes each skill under `.agents/skills/`
whose `skills-lock.json` entry has a `via` and a `sourceType` other than `node_modules`: a skill
another skill pulled in from its own source. `skills sync` fetches it again at the commit that
source pins, so a CI run never keeps a stale copy. It prints `skills: removed <name>` for each. A
skill with no entry in the lock stays, and so does a lock that is missing, on the first sync.

The lock is parsed with a zod schema: a `skills-lock.json` whose `skills` is not a record of
entries exits 1 with the parse error.

## `bascripts types`

It writes the three declaration files that only the dev server writes otherwise, and CI has none,
so the typecheck needs them. All three are gitignored, at the paths of the Layers of
[ADR 0012](../../docs/adr/0012-consumer-apps-lay-out-src-in-layers.md):

- `.expo/types/router.d.ts`, the typed routes of `src/app`, from expo-router's own route reader.
  `expo-router` owns its router server, so the command resolves it through `expo-router` and not
  from the app's root.
- `expo-env.d.ts`, the reference to `expo/types`.
- `src/uniwind-types.d.ts`, the declarations that type every `className`, which
  `uniwind generate-artifacts` writes from `src/global.css`.

It exits 1 when expo-router produces no route declaration, when a module it reads from expo-router
is missing a function it calls, and with the code of `uniwind` when that fails.

## What it leaves to the app

- **The CLIs.** The app installs `skills`, `uniwind` and `expo-router`, and the machine has
  `claude`. The command pins none of them.
- **Which servers.** The list is the stack's. An app that registers a server of its own runs
  `claude mcp add` for it.
- **Running it.** It is a command, not a hook: the app's `prepare` script decides when to sync the
  skills and a CI step when to write the types.

## Versions

It runs on Node 24. It was written against `expo-router` 58.0.32 and `uniwind` 1.14.0, as Daylight
Arc ran them at `41af109`. It reads `expo-router/internal/testing`, `expo-router/_ctx-shared` and
`@expo/router-server/build/typed-routes/generate`, which are internal modules, so a major version of
`expo-router` can move them.
