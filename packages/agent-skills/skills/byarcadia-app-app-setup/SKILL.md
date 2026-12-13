---
name: byarcadia-app-app-setup
description: "@byarcadia-app/agent-skills: set up a new byArcadia Expo app on the stack, in order, from `create-expo-app` to the first green Gate. Use when the dev starts a new Consumer App, or asks to scaffold, bootstrap or set up an app on the byArcadia stack; when they ask which config files a new app writes and what each holds, such as `pnpm-workspace.yaml`, `tsconfig.json`, `.oxfmtrc.json`, `metro.config.js` or `app.config.ts`; or in what order the root layout starts error reporting, storage, i18n and analytics. Not for an app that already runs the stack: wire one Package there with that Package's skill."
---

# Set up a new byArcadia app

A new Consumer App starts from Expo's own template and installs the stack from npm. There is no
starter repository and no generator: each app writes its config files itself, and this skill says
what each one holds and why
([ADR 0013](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0013-daylight-arc-is-the-source-app.md)).

Take the steps in order: each one needs what the one before it wrote. A step shows short fragments.
For a long file it names the file of Daylight Arc, the Source App, to read in full: Daylight Arc
runs every step below. Read it as a Reference (see [The agent side](#the-agent-side)), and copy
nothing that is Daylight Arc's own: its name, bundle id, copy, colours, keys or store data.

Each Package ships a skill of its own, which sets the Package up in detail. Until step 10 links
them, read a Package's skill from
`node_modules/@byarcadia-app/<name>/skills/byarcadia-app-<name>/SKILL.md`.

The rules of `byarcadia-app-stack-rules` hold in every step: `pnpm` and `pnpm dlx`, never `npm`,
`npx`, `yarn` or `bun`; Uniwind's `className`; Metro and the simulator never in the foreground.

## 1. The Expo app and `package.json`

Create the app on the oldest Expo SDK the Packages support, 58, from Expo's default template, then
run its `reset-project` script and delete the example folder it leaves. `expo-template-default` has
no `sdk-58` tag, so name the newest 58 version itself:

```bash
TEMPLATE=$(pnpm view "expo-template-default@^58" version | tail -n 1)
test -n "$TEMPLATE" && pnpm create expo-app <app-name> --template "expo-template-default@$TEMPLATE"
```

An empty version would resolve the template to `latest`, a newer SDK, so the `test` stops there.

Then write `package.json`:

- `main` is `expo-router/entry`.
- `engines.node` is `>=24`: `@byarcadia-app/scripts` runs on Node 24.
- `packageManager` is `pnpm@<version>`, the pnpm the dev runs, so every machine and CI agree.
- The scripts block runs the stack's commands. `APP_VARIANT` picks the build variant of step 5.

```json
{
  "main": "expo-router/entry",
  "scripts": {
    "start": "APP_VARIANT=development expo start --dev-client",
    "ios": "APP_VARIANT=development expo run:ios",
    "check": "dw-sdlc gate",
    "acknowledgements": "bascripts licences",
    "acknowledgements:check": "bascripts licences --check",
    "mcp:setup": "bascripts mcp setup",
    "references:sync": "dw-sdlc references sync",
    "skills:sync": "bascripts skills sync",
    "generate:types": "bascripts types",
    "db:check": "drizzle-kit check",
    "db:generate": "drizzle-kit generate",
    "lint": "oxlint --type-aware --disable-nested-config",
    "lint:fix": "oxlint --type-aware --disable-nested-config --fix",
    "format": "oxfmt --check --disable-nested-config .",
    "format:fix": "oxfmt --disable-nested-config .",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "prepare": "if [ -z \"$CI\" ]; then pnpm skills:sync || echo 'skills sync failed: rerun pnpm skills:sync' >&2; fi"
  },
  "engines": { "node": ">=24" },
  "packageManager": "pnpm@<version>"
}
```

`prepare` syncs the agent skills after each local install, and a failed sync never fails the
install. The `store` scripts join in step 9.

Once `package.json` exists, set up [the agent side](#the-agent-side), so Daylight Arc is a Reference
for every step after this one.

## 2. The config files

Each file below stays written in the app: a shared preset would cost more than the settings it
holds.

**`pnpm-workspace.yaml`**, the supply-chain block. pnpm reads every setting but auth and registry
from it:

```yaml
minimumReleaseAge: 10080 # a release installs once it is 7 days old
minimumReleaseAgeStrict: true # no version clears the wait: fail, never fall back
blockExoticSubdeps: true # no git repository or tarball URL deep in the tree
trustPolicy: no-downgrade # refuse an install whose provenance regressed
audit:
  level: high
nodeLinker: hoisted # Metro, Uniwind and native autolinking expect it
strictDepBuilds: true # an unreviewed install script is an error
allowBuilds: # each entry a decision: `true` once the script was read
  "@sentry/cli": false # downloads a binary the optional dependency already brings
  esbuild: false # drizzle-kit brings the platform binary as an optional dependency
minimumReleaseAgeExclude:
  - "@byarcadia-app/*" # first-party: a week's wait vets nothing
  - dw-sdlc
```

An exclude beyond these two names one Expo-published version, `name@version`, when the SDK's patch
line moves faster than the wait, with a comment that says when it goes. Never a pattern, and never a
package Expo does not publish
([ADR 0015](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0015-expo-sdk-releases-and-first-party-packages-skip-the-wait.md)).
`"@sentry/cli": false` keeps the install from fetching a binary
([ADR 0016](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0016-the-sentry-cli-install-script-stays-blocked.md)). Daylight Arc's `pnpm-workspace.yaml` comments each setting.

**`tsconfig.json`**: Expo's base, made strict, with `@/` as `src/`.

```json
{
  "extends": "expo/tsconfig.base",
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "verbatimModuleSyntax": true,
    "types": ["node"],
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["**/*.ts", "**/*.tsx", ".expo/types/**/*.ts", "expo-env.d.ts"],
  "exclude": ["node_modules", "references", ".claude/worktrees"]
}
```

`pnpm generate:types` writes `.expo/types/`, `expo-env.d.ts` and `src/uniwind-types.d.ts`, which
only the dev server writes otherwise, so CI's typecheck has them.

**`.oxfmtrc.json`**: `printWidth` 100, double quotes, trailing commas, `sortImports` in groups
(builtin, external, internal, relative, style) and `sortPackageJson`. Its `ignorePatterns` hold what
a tool writes or syncs: `.expo`, `ios`, `android`, `references`, `.agents`, `.claude`, the drizzle
migrations, `expo-env.d.ts`, `pnpm-lock.yaml` and `skills-lock.json`. Read Daylight Arc's
`.oxfmtrc.json` for the whole file.

**`babel.config.js`**: `babel-preset-expo` and the `inline-import` plugin, which turns each `.sql`
migration into its text. The `byarcadia-app-database` skill holds the file.

**`metro.config.js`**: three wrappers, in this order. Each export ships its types and `@types/node`
types `__dirname`, so the file needs no `oxlint-disable` line, and the preset fails one as unused:

```js
const { getSentryExpoConfig } = require("@sentry/react-native/metro");
const { withUniwindConfig } = require("uniwind/metro");
const { withMigrations } = require("@byarcadia-app/database/metro");

// Expo's config plus the Debug IDs that match source maps in Sentry.
const config = getSentryExpoConfig(__dirname);
const withMigrationsConfig = withMigrations(config, { migrations: "src/db/migrations" });

// Uniwind stays the outermost wrapper.
module.exports = withUniwindConfig(withMigrationsConfig, {
  cssEntryFile: "./src/global.css",
  dtsFile: "./src/uniwind-types.d.ts",
});
```

`src/global.css` is Uniwind's entry; the `byarcadia-app-ui` skill holds its imports, in order.
`withMigrations` joins with the app's first table, as `drizzle.config.ts` below does: until then the
file has two wrappers.

**`drizzle.config.ts`**: the schema and the migrations inside `src/db/`
([ADR 0017](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0017-drizzle-kit-owns-the-migrations.md)). It joins with the first
table: drizzle-kit writes no migration for an empty schema, so the database waits for one
(`byarcadia-app-database`).

```ts
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "sqlite",
  driver: "expo",
  schema: "./src/db/schema",
  out: "./src/db/migrations",
});
```

**`vitest.config.mts`**: the `@/` alias, which Metro reads from `tsconfig.json` and vitest does not,
and a time zone far from the tests' own, so code that reads the machine's zone fails:

```ts
import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: [{ find: /^@\//, replacement: fileURLToPath(new URL("src/", import.meta.url)) }],
  },
  test: {
    include: ["src/**/*.test.ts"],
    env: { TZ: "Pacific/Kiritimati" },
  },
});
```

## 3. The Packages and Tools

Install each one pinned exactly, with `-E`. A Package's Install section, in its README and its
skill, lists its peers; an Expo module among them goes through `pnpm expo install`, which picks the
SDK's version.

- The Packages every app wires in its root layout: `error-reporting`, `storage`, `i18n`, `ui`,
  `database` and `analytics`.
- A Package one feature needs, such as `payments`, `reminders`, `dates`, `search`, `store-review`,
  `biometrics`, `data-export` or `device-location`, joins when that feature does.
- The Tools, as dev dependencies: `@byarcadia-app/agent-skills`, `@byarcadia-app/anti-slop`,
  `@byarcadia-app/oxlint-config` and `@byarcadia-app/scripts`, with the CLIs they run: `oxlint` at
  the version anti-slop's peer names, `oxlint-tsgolint`, `oxfmt`, `skills`, `drizzle-kit`,
  `typescript`, `vitest` and `@types/node`, which the Node config files read.

```bash
pnpm add -D -E @byarcadia-app/agent-skills @byarcadia-app/anti-slop @byarcadia-app/oxlint-config @byarcadia-app/scripts
```

A third-party package installs at the newest version that clears the wait of step 2.

## 4. `oxlint.config.mts`

The `.mts` extension keeps Node from warning on each run: an Expo app's `package.json` sets no
`"type": "module"`. The config extends `@byarcadia-app/oxlint-config`, loads anti-slop and turns its
rules on one by one, and holds the Layers of step 7 through `layerOverrides`:

```ts
import oxlintConfig from "@byarcadia-app/oxlint-config";
import { layerOverrides } from "@byarcadia-app/oxlint-config/layers";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [oxlintConfig],
  jsPlugins: ["@byarcadia-app/anti-slop"],
  rules: {
    "anti-slop/no-dynamic-process-env": "error",
  },
  overrides: layerOverrides({
    layers: {
      app: ["providers", "modules", "db", "shared", "infra", "config", "localization"],
      providers: ["modules", "db", "shared", "infra", "config", "localization"],
      modules: ["db", "shared", "infra", "config", "localization"],
      db: ["infra", "config", "localization"],
      shared: ["infra", "config", "localization"],
      infra: ["config", "localization"],
      config: [],
      localization: [],
    },
    entered: ["modules", "infra"],
    enteredWhole: ["db", "config"],
    owners: {
      "@sentry/react-native": "src/infra/error-reporting/",
      "posthog-react-native": "src/infra/analytics/",
      "react-native-mmkv": "src/infra/storage/",
    },
    // Sentry starts before any other code: the root layout imports its init past the index.
    deepImports: { "src/app/_layout.tsx": ["@/infra/error-reporting/init"] },
    docs: "src/AGENTS.md",
  }),
  ignorePatterns: [
    "node_modules",
    ".expo",
    "dist",
    "ios",
    "android",
    "references",
    "src/db/migrations",
    ".agents",
    ".claude",
    "expo-env.d.ts",
    // Its `vitest/config` types load Node's globals into the type-aware program.
    "vitest.config.mts",
  ],
});
```

`owners` names each vendor SDK and the one folder of `src/infra/` that wires it. A new app sets no
`paired`, and no `deepImports` but the Sentry init, until its code needs one. The README of
`@byarcadia-app/oxlint-config` explains each key, and Daylight Arc's `oxlint.config.mts` shows the
anti-slop rules a Consumer App turns on.

## 5. `app.config.ts` and `eas.json`

`app.config.ts` reads `APP_VARIANT` and builds three variants that install side by side:

| `APP_VARIANT` | bundle id             | name              |
| ------------- | --------------------- | ----------------- |
| `development` | `<bundle id>.dev`     | `<App> (Dev)`     |
| `preview`     | `<bundle id>.preview` | `<App> (Preview)` |
| unset         | `<bundle id>`         | `<App>`           |

It also sets the `scheme`, `experiments.typedRoutes` and `experiments.reactCompiler`, and the
plugins: `expo-router`, `expo-localization` with the supported languages, Sentry's
`@sentry/react-native/expo` with the organization and project, and `expo-splash-screen`. In an EAS
build of preview or production, it warns on stderr for each field of `env` (step 6) that is unset.

`eas.json` holds one build profile per variant, each with its `environment`:

- `development`: `developmentClient`, internal distribution, `env.APP_VARIANT` `development`;
  `ios-simulator` extends it with `ios.simulator`.
- `preview`: internal distribution, `autoIncrement`, `env.APP_VARIANT` `preview`.
- `production`: `autoIncrement`, no `APP_VARIANT`.

`cli.appVersionSource` is `remote`. `submit.production.ios.ascAppId` is the app's App Store Connect
id, which `bascripts store` reads in step 9. Read Daylight Arc's `app.config.ts` and `eas.json` for
the whole files.

## 6. `.env.example` and `src/config/`

`.env.example` lists every key with a comment, and every key is optional: a missing or malformed
value turns its feature off. A developer copies it to `.env.local`, which git ignores.

```bash
# The EAS environment: development, preview or production.
EXPO_PUBLIC_ENVIRONMENT=
# Sentry DSN. Error reporting stays off without it.
EXPO_PUBLIC_SENTRY_DSN=
# PostHog project key, `phc_…`, never a personal `phx_` key: the bundle is public.
EXPO_PUBLIC_POSTHOG_API_KEY=
```

`src/config/env.ts` is the one file that reads `process.env`, and it parses each key with zod.
Metro inlines only a literal `process.env.NAME`, which anti-slop's `no-dynamic-process-env` holds:

```ts
// src/config/env.ts
import { z } from "zod";

export const env = z
  .object({
    environment: z.enum(["development", "preview", "production"]).optional().catch(undefined),
    sentryDsn: z
      .string()
      .regex(/^https:\/\/\w+@\S+\/\d+$/)
      .optional()
      .catch(undefined),
    posthogApiKey: z
      .string()
      .regex(/^phc_\S+$/)
      .optional()
      .catch(undefined),
  })
  .parse({
    environment: process.env.EXPO_PUBLIC_ENVIRONMENT,
    sentryDsn: process.env.EXPO_PUBLIC_SENTRY_DSN,
    posthogApiKey: process.env.EXPO_PUBLIC_POSTHOG_API_KEY,
  });
```

`src/config/index.ts` exports `env` and the app's constants by name. A test of `env.ts` stubs each
key and imports the module again.

## 7. The Layers of `src/` and `src/AGENTS.md`

Lay `src/` out in the eight Layers of
[ADR 0012](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0012-consumer-apps-lay-out-src-in-layers.md):
`app`, `providers`, `modules`, `db`, `shared`, `infra`, `config` and `localization`. Move the
template's routes into `src/app/`. The ADR says what each Layer holds, which Layer imports which,
and which ones are entered through an `index.ts`.

Write `src/AGENTS.md`, with `src/CLAUDE.md` a symlink to it. It holds:

- a table of the Layers: what each holds, what it imports, and the doc to read before a change;
- where a new file goes: where the code that imports it is, never where its name points; product
  logic in `modules/`; a vendor SDK only in the folder that wires it.

Daylight Arc's `src/AGENTS.md` is the example.

## 8. The root layout

Each Package that the root layout starts gets a folder of `src/infra/`, set up by that Package's
skill: `infra/error-reporting/` with its `init.ts`, `infra/storage/`, `infra/color-scheme/`,
`infra/analytics/` and `infra/query-client/`. The i18next instance lives in `src/localization/`, the
database gate in `src/db/`, and `UiProviders` and `QueryProvider` in `src/providers/`.

`src/app/_layout.tsx` starts them in this order:

```tsx
// src/app/_layout.tsx
import "@/infra/error-reporting/init";
import "@/localization";
import "@/global.css";
import { Stack, useSegments } from "expo-router";

import { DatabaseGate } from "@/db";
import { startAnalytics, useScreenTracking } from "@/infra/analytics";
import { applyStoredColorScheme } from "@/infra/color-scheme";
import { ErrorBoundary } from "@/infra/error-reporting";
import { QueryProvider } from "@/providers/query-provider";
import { UiProviders } from "@/providers/ui-providers";

export { ErrorBoundary };

applyStoredColorScheme();
startAnalytics();

export default function RootLayout() {
  useScreenTracking(useSegments());

  return (
    <UiProviders>
      <DatabaseGate>
        <QueryProvider>
          <Stack screenOptions={{ headerShown: false }} />
        </QueryProvider>
      </DatabaseGate>
    </UiProviders>
  );
}
```

| what                                | why here                                                                                             | skill                           |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------- |
| error reporting, `init` imported    | Sentry starts before any other code, so it sees a crash in any import below                          | `byarcadia-app-error-reporting` |
| storage                             | no line of its own: the colour scheme and analytics import `@/infra/storage`, which opens MMKV first | `byarcadia-app-storage`         |
| i18n, `@/localization` imported     | the providers' labels call `t`, so i18next is set up before them                                     | `byarcadia-app-i18n`            |
| colour scheme                       | the stored scheme applies before the first frame, with no flash                                      | `byarcadia-app-ui`              |
| the providers, `UiProviders`        | gestures, keyboard, HeroUI and ui's provider wrap every screen, the database error included          | `byarcadia-app-ui`              |
| the database gate                   | migrates and seeds before any query runs, so it sits outside the query provider; joins with a table  | `byarcadia-app-database`        |
| the query provider                  | every screen reads the database through TanStack Query                                               | `byarcadia-app-database`        |
| analytics, `startAnalytics()`       | reads the stored switch, then starts PostHog only when it is on and a key is set                     | `byarcadia-app-analytics`       |
| screen tracking                     | runs in the layout, the one component that sees every route                                          | `byarcadia-app-analytics`       |
| the error boundary, `ErrorBoundary` | Expo Router renders the exported boundary in place of a route that throws                            | `byarcadia-app-error-reporting` |

A feature's own gate or sync, such as onboarding or reminders, goes inside the query provider, in
the module that owns it.

## 9. The `store/` data

The app keeps its App Store data in git under `store/` and syncs it with App Store Connect through
`bascripts store`, on the `asc` CLI at the version the Tool pins:

- `store/listing/`: `listing.json` (the brand and the locales), `app-info/` and `version/` per
  locale, `blocked-terms.txt` and `tracked-keywords.json`;
- `store/shots/<locale>/`: the Store shots;
- `store/pricing/prices.json`: the base price and each price set by hand.

Once the app exists in App Store Connect, `bascripts store listing --pull` writes the Listing files
from it. Add the `store` scripts. Each offline one runs with no `asc` and no network, and joins the
Gate with the first file it checks (step 11):

```json
{
  "scripts": {
    "listing:check": "bascripts store listing --offline",
    "store:listing": "bascripts store listing",
    "shots:check": "bascripts store shots --offline",
    "store:shots-sync": "bascripts store shots",
    "pricing:check": "bascripts store pricing --offline",
    "store:pricing": "bascripts store pricing"
  }
}
```

A free app that sells an in-app purchase, such as a lifetime licence, names it as `inAppPurchase` in
`prices.json`, so the prices are the purchase's and the app stays free.
`node_modules/@byarcadia-app/scripts/README.md` holds each file's shape and each command's flags.

## 10. `pnpm mcp:setup` and `pnpm skills:sync`

`pnpm mcp:setup` registers the stack's MCP servers with `claude` on this machine, in the project's
local scope. It is safe to rerun, and each developer runs it once.

`pnpm skills:sync` installs the agent skills: each `@byarcadia-app/*` Package's own skill, linked
from `node_modules`, and the vendor skills `@byarcadia-app/agent-skills` pins, each at its commit.
It writes `.agents/skills/`, the links in `.claude/skills/` and `skills-lock.json`. Before the first
run:

- In `pnpm-workspace.yaml`, deny pnpm's own link of each Package's skill, so no skill is linked a
  second time under a `pnpm-` name:

  ```yaml
  permissions:
    "@byarcadia-app/agent-skills":
      skills: false
  ```

  One entry per `@byarcadia-app/*` dependency.

- In `.gitignore`, keep the Packages' skills out of git, since `prepare` links them at each install,
  and track the vendor skills, so a bump shows their text:

  ```gitignore
  /.agents/skills/byarcadia-app-*
  /.claude/skills/byarcadia-app-*
  ```

Commit `skills-lock.json`. The engineering skills the app adds itself are under
[The agent side](#the-agent-side).

## 11. The repository side and the Gate

These files run around the code, and each one is the app's to write. Read Daylight Arc's for the
whole file:

| file                                                         | what it does                                                                      |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| `.husky/pre-commit`, `.lintstagedrc.js`                      | lint-staged formats and lints the staged files, skipping `.oxfmtrc.json`'s ignore |
| `.husky/pre-push`                                            | runs `pnpm check`, so a red Gate never leaves the machine                         |
| `.github/workflows/`                                         | the quality gate on each pull request, the dependency audit and the secrets scan  |
| `.github/dependabot.yml`, `.github/PULL_REQUEST_TEMPLATE.md` | the dependency bumps and the pull request's sections                              |
| `.claude/settings.json`                                      | the deny rules every machine shares; `dw-sdlc setup` writes only the local file   |
| `assets/acknowledgements/`, the `acknowledgements` scripts   | `bascripts licences` writes the list every App Store app owes                     |

`prepare` runs `husky` before the skills sync. Each `uses:` in a workflow names a full commit SHA
and a `# vX.Y.Z` comment, as the `pinned-actions` Check holds.

`dw-sdlc setup` writes a minimal Gate into `.ai/agentic.config.json`. A Step joins once what it
checks exists, so the Gate never passes over an empty folder:

| Step                                                | joins                        |
| --------------------------------------------------- | ---------------------------- |
| `bascripts types`, oxlint, oxfmt, `tsc`, vitest     | on day one                   |
| `pnpm acknowledgements:check`                       | on day one                   |
| `pnpm references:setup --check`, `pnpm skills:sync` | on day one                   |
| `drizzle-kit check`                                 | with the first table         |
| `pnpm listing:check`                                | with `listing --pull`        |
| `pnpm shots:check`                                  | with the first Store shots   |
| `pnpm pricing:check`                                | with the first `prices.json` |

The Checks are Daylight Arc's set from day one: `agents-map`, `markdown-refs`,
`temporal-language`, `comment-budget`, `decision-records`, `routed-docs`, `disable-directives`,
`pinned-actions`, `file-size-ratchet`, `primitives` over `src` and `scripts`, and a
`markdown-budget` entry per doc the app has.

Run `pnpm check` last: the app is set up when the Gate is green.

## The agent side

`dw-sdlc` sets up how an agent works in the app, and this skill only points at it:

- `pnpm dlx dw-sdlc setup --dry-run` reports what the setup writes. After the dev's yes,
  `--add-package` pins `dw-sdlc` as a dev dependency, writes the Gate into `.ai/agentic.config.json`,
  and writes the machine's local config and the permission rules and hooks of `.claude`. Its answer
  lists the agent's next steps; follow them.
- `pnpm exec dw-sdlc references setup` writes the References' Router, `references/AGENTS.md`, and
  their ignore rules.
- `pnpm exec dw-sdlc references add` lands Daylight Arc as a Reference, from an entry on stdin whose
  `repository` is the URL the dev gives. The repository is private, and only a maintainer can sync
  it; without it, the fragments above stand alone.

The engineering skills come from `mattpocock/skills`, and the app adds them itself:
`@byarcadia-app/agent-skills` pins only skills a rule of `byarcadia-app-stack-rules` wins over, so
`pnpm skills:sync` does not install them. Install them at the commit Daylight Arc pins, a commit at least seven days old as a
dependency is ([ADR 0004](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0004-dependencies-wait-seven-days-and-are-pinned-exactly.md)):

```bash
DISABLE_TELEMETRY=1 pnpm exec skills add mattpocock/skills@abeeaf95660ba9e8b7c753eb38f441ca707a8823 \
  -a claude-code universal -y \
  -s code-review -s codebase-design -s diagnosing-bugs -s domain-modeling -s grill-with-docs \
  -s grilling -s handoff -s implement -s implement-spec -s improve-codebase-architecture -s retro \
  -s setup-matt-pocock-skills -s tdd -s to-spec -s to-tickets -s triage -s wayfinder \
  -s writing-for-agents
```

`universal` beside `claude-code` keeps the files in `.agents/skills/` and links them from
`.claude/skills/`, as `skills:sync` lays out the vendor skills; `claude-code` alone copies them into
`.claude/skills/`. Commit the skills and `skills-lock.json`. Then the dev runs
`/setup-matt-pocock-skills`, which writes `docs/agents/` and the `## Agent skills` section the other
skills read.

The docs skeleton of the app, its root `AGENTS.md`, `GLOSSARY.md` and `docs/adr/`, comes from the
`writing-for-agents` and `domain-modeling` skills. Write the root `AGENTS.md` once the steps above
are done, so its commands and its Task Router point at files that exist.

The app's docs hold only what is the app's own; the stack's stay where they are kept once:

- A stack decision is an ADR of foundation. The app cites it by its URL and never copies it, so it
  has one number everywhere and the `decision-records` Check sees no gap.
- How the app uses a Package is that Package's skill. A doc of `docs/agents/` holds the app's part
  of it, such as its storage keys, its events or its screens, and links the skill for the rest.
- A term of the stack, such as a Layer or a Package, is foundation's `GLOSSARY.md`; the app's
  glossary holds its domain.
