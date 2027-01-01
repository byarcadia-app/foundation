# Migrations

Part of the `byarcadia-app-database` skill. Read it to set up drizzle-kit, Babel and Metro, or to change the schema.

## Contents

- [Migrations](#migrations)

## Migrations

drizzle-kit writes the app's migrations from its schema. Under `driver: "expo"` it also writes
`migrations.js` beside the `.sql` files. That file imports each `.sql` file, and its default export
is what `MigrationGate` takes:

```ts
// drizzle.config.ts
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "sqlite",
  driver: "expo",
  schema: "./src/db/schema",
  out: "./src/db/migrations",
});
```

```json
{
  "scripts": {
    "db:generate": "drizzle-kit generate",
    "db:check": "drizzle-kit check"
  }
}
```

An app wires drizzle-kit with its first table, never before it: drizzle-kit writes no migration
and no `migrations.js` for an empty schema, and an empty `src/db/schema/index.ts` fails the lint
preset. Until that table exists, the app has no `withMigrations` in `metro.config.js` and no
`drizzle.config.ts`, and a placeholder table only leaves a migration to drop. An app made from the
Starter has its `DatabaseGate` from the start, over an empty journal in `src/db/database-gate.tsx`:
the default export of `migrations.js` takes its place with the first table.

After each change to the schema, `pnpm db:generate` writes the next migration, and the app commits
it. A migration that has run on a device is never edited: Drizzle's migrator records it in
`__drizzle_migrations` and never runs it again. A change goes in a new migration. One that rewrites
rows gets a test over old rows, as [Testing](testing.md#a-migration-over-old-rows) shows.

`MigrationGate` turns foreign keys off on the connection before the migrations and back on after
them, so a table drizzle-kit recreates does not take its children's rows with it.

After a launch that applied a migration, the gate checks every foreign key. A row whose foreign key
names no row reaches `onError` with `"migrate"`, and so does a key SQLite cannot follow, such as one
that references a column without a unique index. The app opens either way. The gate counts the rows
of `__drizzle_migrations` before and after the run: a launch with no new migration scans nothing,
so a violation is reported once, on the launch that caused it.

Two settings bundle the `.sql` files into the app. Babel's `inline-import` plugin turns each
`.sql` import into the file's text, and Metro reads `.sql` as source. The Babel line stays in the
app: a preset for one line costs more than the line. An app with no `babel.config.js` writes one
with `pnpm expo customize babel.config.js`, which also installs `babel-preset-expo`:

```js
// babel.config.js
module.exports = function (api) {
  api.cache(true);

  return {
    presets: ["babel-preset-expo"],
    plugins: [["inline-import", { extensions: [".sql"] }]],
  };
};
```

`withMigrations` from `@byarcadia-app/database/metro` writes the Metro side. It adds `sql` to
`resolver.sourceExts`, and adds a hash of the migrations to `cacheVersion`:

```js
// metro.config.js
const { getDefaultConfig } = require("expo/metro-config");
const { withMigrations } = require("@byarcadia-app/database/metro");

module.exports = withMigrations(getDefaultConfig(__dirname), {
  migrations: "src/db/migrations",
});
```

- Without the hash, Metro keeps the cached `migrations.js` with the text of a migration the app
  has edited: it keys that file's cached transform by the file's own content, not by the `.sql`
  files it imports. The hash reads each `.sql` file in name order, so an edited, added, removed or
  renamed migration changes it, and Metro drops the cache the next time it starts.
- `migrations` is the folder of `.sql` files, absolute or relative to the config's `projectRoot`,
  which Expo's `getDefaultConfig(__dirname)` sets.
- It returns a new config and leaves its argument as it was, so the app uses the return value. It
  runs on Node under Metro and imports nothing that loads React Native, so it sits inside the app's
  other wrappers; Uniwind's `withUniwindConfig` stays the outermost.
- Like every entry, it is ES module only. The CommonJS `metro.config.js` loads it with `require`,
  which Node 22.12 and later can do for an ES module.

With Sentry's and Uniwind's wrappers around it:

```js
// metro.config.js
const { getSentryExpoConfig } = require("@sentry/react-native/metro");
const { withMigrations } = require("@byarcadia-app/database/metro");
const { withUniwindConfig } = require("uniwind/metro");

const config = withMigrations(getSentryExpoConfig(__dirname), {
  migrations: "src/db/migrations",
});

module.exports = withUniwindConfig(config, {
  cssEntryFile: "./src/global.css",
  dtsFile: "./src/uniwind-types.d.ts",
});
```

The app's Gate runs `pnpm db:check`, which fails when two migrations name the same parent
snapshot, as two merged branches that each generated one do. To fix a collision, drop the migration
that has run nowhere: its `.sql` file, its `meta/` snapshot and its entry in
`meta/_journal.json`. Then run `pnpm db:generate` again.
