# @byarcadia-app/database

The on-device database of an Expo app: one SQLite file, opened with
[expo-sqlite](https://docs.expo.dev/versions/latest/sdk/sqlite/) and queried with
[Drizzle ORM](https://orm.drizzle.team/) (ADR 0010). `createDatabase` turns on the pragmas of the
connection the app opens and returns its Drizzle database. `Db` types the app's query functions.
`MigrationGate` holds the app's tree back until its migrations, and a first-launch seed, have run,
and draws the app's error screen when the file does not open.
`queryClientOptions` holds the options of the app's `QueryClient` for a local database, and
`useAppStateFocus` tells TanStack Query when the app returns to the foreground. `openTestDb`, from
the `./testing` entry, gives the app's tests a fresh database at its latest migration, on Node, and
`openOlderTestDb` one at an older migration, to run the next ones over old rows.
`wipeDatabase` deletes every row and its bytes. `withMigrations`, from the `./metro` entry, wires the migrations into the app's Metro config.

## Install

An Expo SDK module installs with `pnpm expo install`, so its version follows the app's Expo SDK.
Every other dependency installs with `pnpm add`:

```bash
pnpm add @byarcadia-app/database drizzle-orm @tanstack/react-query
pnpm add -D drizzle-kit babel-plugin-inline-import
pnpm expo install expo-sqlite
```

## Peers

| peer dependency         | version |
| ----------------------- | ------- |
| `@tanstack/react-query` | ^5.0.0  |
| `drizzle-orm`           | ^0.45.0 |
| `react`                 | ^19.0.0 |
| `react-native`          | >=0.88  |

## Setup

The app installs expo-sqlite and passes `createDatabase` the function that opens its database, once.
The Package never imports expo-sqlite.

```ts
// src/db/client.ts
import { createDatabase, type Db } from "@byarcadia-app/database";
import { openDatabaseSync } from "expo-sqlite";

import * as schema from "./schema";

/** The app's one connection: import `db`, never call `openDatabaseSync` a second time. */
export const db = createDatabase(() => openDatabaseSync("my-app.db"), schema);

/** What every query function takes first. */
export type AppDb = Db<typeof schema>;
```

`createDatabase(open, schema)` opens the connection, runs two pragmas on it and returns the database
Drizzle's expo-sqlite driver builds over it, with the schema for relational queries:

- `PRAGMA foreign_keys = ON`. SQLite ships with foreign keys off; without it, an
  `onDelete: "cascade"` in the schema leaves the child rows behind.
- `PRAGMA journal_mode = WAL`.

That database frees the statement of each query once it has run. One made with `.prepare()` stays
for its owner, who makes it once, as `references/queries.md` of the Package skill shows.

A file that does not open throws nothing here, where a throw would stop the app as it loads:
`MigrationGate` reports it and draws the error screen, as `references/migration-gate.md` of the
Package skill shows. `createDatabase` also takes a connection the app has opened, and then throws.

SQLite keeps the last rows in a WAL, the `-wal` file beside the database. When the database file is
gone or empty, it takes that for a new database and deletes the WAL, without an error. Pass
`{ fileSize }` as the third argument, and such a WAL is a file that does not open: nothing touches
it. `references/migration-gate.md` of the Package skill shows `fileSize` over expo-file-system.

`db.$client` is the connection, for what takes it as it is, such as Drizzle Studio's bridge in
development, which `references/drizzle-studio.md` of the Package skill shows.

## Exports

<!-- oxfmt-ignore -->
| export | what it does | docs |
| --- | --- | --- |
| `createDatabase` | Opens the database, with Drizzle over it. | [setup] |
| `MigrationGate` | Holds the tree until migrations run. | [gate] |
| `queryClientOptions` | Holds a local database's query options. | [reads] |
| `useAppStateFocus` | Refetches on return to the foreground. | [reads] |
| `wipeDatabase` | Deletes every row and its bytes. | [wipe] |
| `openTestDb` | Opens a migrated database in a test. | [test] |
| `openOlderTestDb` | Opens a test database some migrations back. | [older] |
| `withMigrations` | Wires migrations into Metro. | [mig] |

[setup]: #setup
[gate]: skills/byarcadia-app-database/references/migration-gate.md
[reads]: skills/byarcadia-app-database/references/reads.md
[wipe]: skills/byarcadia-app-database/references/wipe.md
[test]: skills/byarcadia-app-database/references/testing.md
[older]: skills/byarcadia-app-database/references/testing.md#a-migration-over-old-rows
[mig]: skills/byarcadia-app-database/references/migrations.md

The app's side of the database has files of its own: [query functions](skills/byarcadia-app-database/references/queries.md),
[lint rules](skills/byarcadia-app-database/references/lint.md) and
[Drizzle Studio](skills/byarcadia-app-database/references/drizzle-studio.md).

## Errors

The Package shows nothing of its own. Each failure lands in the app, which reports it, shows it, or
both:

| failure                                       | where it lands                                                                                                                                 | the app                                                                                      |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| a file that does not open                     | as a failed migration, with `"open"`; the migrations and the seed do not run                                                                   | reports it, hides its splash screen, renders its own screen, and never closes the connection |
| a WAL whose database file is gone or empty    | the same, with `"open"`, when the app passes `fileSize`; without it SQLite deletes the WAL and reports nothing                                 | the same, and leaves both files as they are                                                  |
| a migration                                   | `renderError` builds the error screen; `onError` with `"migrate"` reports before the error screen paints or runs its `useEffect` mount effects | reports it, hides its splash screen, renders its own screen                                  |
| a broken foreign key after the migrations     | `onError` with `"migrate"`, once, on the launch that applied the migration; the children render                                                | reports it and fixes the rows with its next migration                                        |
| the seed's run, or a flag that fails to write | `onError` with `"seed"`                                                                                                                        | reports it; the person sees the app without its defaults                                     |
| a read                                        | the query's `isError`, at once, as `retry` is `false`                                                                                          | renders something in place of the rows                                                       |
| a write the person started                    | the mutation's `onError`                                                                                                                       | reports it and shows a notice in its own words                                               |
| the wipe                                      | a throw at its caller: before its commit every row is there, after it the rows are gone and their bytes may be on the disk                     | reports it, tells the person that the deletion did not finish, and lets them run it again    |
| a missing migrations folder in Metro's config | `withMigrations` throws `ENOENT` naming the folder, and Metro does not start                                                                   | fixes the `migrations` path in `metro.config.js`                                             |

A report carries the Package's operation, `"open"`, `"migrate"` or `"seed"`, and the error.

## Testing

`@byarcadia-app/database/testing` opens a fresh database at its latest migration, on Node, so the
app's tests run its own query functions. `openOlderTestDb` opens one as the first migrations left it,
and its `migrate` runs the rest as `MigrationGate` does.
[Testing](skills/byarcadia-app-database/references/testing.md) shows a test of each.

## Agent skill

The Package ships its Package skill for the Consumer App's coding agent,
`skills/byarcadia-app-database/`, beside `CHANGELOG.md`. It covers the setup in an Expo Router app,
the errors, a new table, the query functions, the wipe and the migration between versions, for the
version installed. Link
it into the app's `.agents/skills/` and `.claude/skills/` once:

```bash
pnpm dlx skills@1.10.0 sync -a claude-code -y
```

The link points into `node_modules`, so each later install of the Package brings its own skill.

## Source

The code comes from Grateful Me at
`7093192f`:
`src/db/client.ts`, `src/shared-components/providers/db-provider/db-provider.tsx`,
`src/db/hooks/use-seed-database.ts`,
`src/shared-components/providers/query-provider/query-provider.tsx`,
`src/shared-components/drizzle-studio.tsx`, `src/modules/settings/utils/delete-all-data.ts`,
`drizzle.config.ts`, `babel.config.js`, `metro.config.js`, the rules in `docs/agents/db.md`, and
`scripts/db-harness.mjs`. Grateful Me keeps its own copy.

`withMigrations` comes from Daylight Arc at
`41af1091`:
`metro.config.js` and `scripts/migrations-cache-version.mjs`.

## License

MIT
