# The config files

Part of the `byarcadia-app-app-setup` skill. Read it at step 2, to write each config file of a new app.

## Contents

- [`pnpm-workspace.yaml`](#pnpm-workspaceyaml)
- [`tsconfig.json`](#tsconfigjson)
- [`.oxfmtrc.json`](#oxfmtrcjson)
- [`babel.config.js`](#babelconfigjs)
- [`metro.config.js`](#metroconfigjs)
- [`drizzle.config.ts`](#drizzleconfigts)
- [`vitest.config.mts`](#vitestconfigmts)

## `pnpm-workspace.yaml`

The supply-chain block. pnpm reads every setting but auth and registry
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

## `tsconfig.json`

Expo's base, made strict, with `@/` as `src/`.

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

## `.oxfmtrc.json`

`printWidth` 100, double quotes, trailing commas, `sortImports` in groups
(builtin, external, internal, relative, style) and `sortPackageJson`. Its `ignorePatterns` hold what
a tool writes or syncs: `.expo`, `ios`, `android`, `references`, `.agents`, `.claude`, the drizzle
migrations, `expo-env.d.ts`, `pnpm-lock.yaml` and `skills-lock.json`. Read Daylight Arc's
`.oxfmtrc.json` for the whole file.

## `babel.config.js`

`babel-preset-expo` and the `inline-import` plugin, which turns each `.sql`
migration into its text. The `byarcadia-app-database` skill holds the file.

## `metro.config.js`

Three wrappers, in this order. Each export ships its types and `@types/node`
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

## `drizzle.config.ts`

The schema and the migrations inside `src/db/`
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

## `vitest.config.mts`

The `@/` alias, which Metro reads from `tsconfig.json` and vitest does not,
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
