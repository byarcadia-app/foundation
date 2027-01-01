---
name: byarcadia-app-database
description: "@byarcadia-app/database: the on-device database, Drizzle ORM over the app's expo-sqlite connection read through TanStack Query, with a migration gate and a test database. Use when the app adds its database, a table, a query function, a mutation, a seed or a wipe; when it tests its queries; or when it bumps @byarcadia-app/database to a version with breaking changes."
---

# @byarcadia-app/database

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/database`. Its Install, Peers, Setup and Errors sections are copied
from that version's README.

## When to reach for it

- The app keeps relational data on the device, in one SQLite file, and reads it into React.
- The app adds a table, a query function, a hook over one, a seed or a wipe.
- The app's tests run its query functions on its own schema and migrations.

The app calls expo-sqlite itself in one place: its client file opens the connection. Every query
is Drizzle's own API, which the Package does not wrap. A setting or a flag belongs in the app's
key-value storage, such as `@byarcadia-app/storage`, not in a table; the seed's flag lives there.
The data stays on the device: the Package has no sync, backup, encryption or full-text search.

## Set it up in an Expo Router app

Take these steps in order; the Setup section below and `references/` hold the code they put in the app.

The paths below follow the layered `src/` of
[ADR 0012](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0012-consumer-apps-lay-out-src-in-layers.md).
An app with a layout of its own keeps it: put each file where the app keeps that kind of file, and
never move one the app has.

1. Read the app first:
   - `package.json`, for `@byarcadia-app/database`, `drizzle-orm`, `drizzle-kit`,
     `@tanstack/react-query`, `expo-sqlite`, `@byarcadia-app/anti-slop` and
     `@byarcadia-app/error-reporting`;
   - every call of `openDatabaseSync`, `openDatabaseAsync` or `SQLiteProvider` today;
   - `babel.config.js`, `metro.config.js`, the root layout `src/app/_layout.tsx` and how it hides
     its splash screen, the app's storage registry and its error reporter.
2. Install with pnpm, as the Install section below shows. expo-sqlite is a native module, so the
   development build needs a rebuild before it runs.
3. Write the schema under `src/db/schema/`. Every table carries `createdAt` and `updatedAt`.
4. Add `drizzle.config.ts`, the Babel plugin, `withMigrations` in `metro.config.js` and the two
   scripts, as `references/migrations.md` shows. `withMigrations` goes inside the app's other Metro
   wrappers; Uniwind's `withUniwindConfig` stays the outermost. Run `pnpm db:generate`, and add `pnpm db:check` to the app's Gate.
5. Create `src/db/client.ts`: `createDatabase` over the one `openDatabaseSync`, and the app's `Db`
   type. Pass it `fileSize`, as `references/migration-gate.md` shows, so a WAL whose database file is
   gone keeps its rows; it needs `pnpm expo install expo-file-system`.
6. When the app ships default rows, add the seed's flag to the app's storage and write
   `src/db/seed.ts`. Its `run` deletes its own rows, named by fixed ids, then inserts them.
7. Render `MigrationGate` in `src/db/database-gate.tsx`, and that gate in the root layout, outside
   `QueryClientProvider`, as `references/migration-gate.md` shows. Its `onError` reports
   through the app's error reporter and hides the splash screen on `"open"` and `"migrate"`; `renderError` is
   the app's own screen. With `@byarcadia-app/error-reporting`, add `"open"`, `"migrate"` and `"seed"`, the Package's own names, to
   the app's list of operations.
8. Create the app's `QueryClient` once, at module scope, from `queryClientOptions`, in
   `src/infra/query-client/index.ts`. Render `QueryClientProvider` in
   `src/providers/query-provider.tsx`, and call `useAppStateFocus()` in the same component.
9. Mount the Drizzle Studio bridge behind `__DEV__` in `src/db/database-gate.tsx`, beside `MigrationGate`, as `references/drizzle-studio.md` shows.
10. Turn on the three lint rules of `references/lint.md`: two from `anti-slop`, one native.
11. Write a test of a query function on `openTestDb`, as `references/testing.md` shows. A later
    migration that rewrites rows gets one on `openOlderTestDb`.
12. Run the app's type check, lint and tests, then the app.

<!-- README.md#install -->

## Install

An Expo SDK module installs with `pnpm expo install`, so its version follows the app's Expo SDK.
Every other dependency installs with `pnpm add`:

```bash
pnpm add @byarcadia-app/database drizzle-orm @tanstack/react-query
pnpm add -D drizzle-kit babel-plugin-inline-import
pnpm expo install expo-sqlite
```

<!-- /README.md#install -->

<!-- README.md#peers -->

## Peers

| peer dependency         | version |
| ----------------------- | ------- |
| `@tanstack/react-query` | ^5.0.0  |
| `drizzle-orm`           | ^0.45.0 |
| `react`                 | ^19.0.0 |
| `react-native`          | >=0.88  |

<!-- /README.md#peers -->

<!-- README.md#setup -->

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

<!-- /README.md#setup -->

<!-- README.md#errors -->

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

<!-- /README.md#errors -->

## References

- [`references/migrations.md`](references/migrations.md): open it when the app adds its database or changes its schema.
- [`references/migration-gate.md`](references/migration-gate.md): open it when the app renders `MigrationGate`, seeds default rows, handles a database file that does not open or passes `fileSize`.
- [`references/queries.md`](references/queries.md): open it when the app writes a query function, runs a write often, calls `.prepare()` or adds a table.
- [`references/reads.md`](references/reads.md): open it when the app creates its `QueryClient`, or reads or invalidates rows.
- [`references/wipe.md`](references/wipe.md): open it when the app deletes all of the person's data with `wipeDatabase`.
- [`references/drizzle-studio.md`](references/drizzle-studio.md): open it when the app mounts Drizzle Studio.
- [`references/lint.md`](references/lint.md): open it when the app turns on the database's lint rules.
- [`references/testing.md`](references/testing.md): open it when the app tests a query function on `openTestDb`, or a migration over old rows.

## Migrate between versions

The changelog is the migration guide, and it ships in the Package:
`node_modules/@byarcadia-app/database/CHANGELOG.md`.

1. Note the version the app has, from its `package.json` and lockfile.
2. Install the target version: `pnpm add @byarcadia-app/database@<version>`. While the Package is
   0.x, each minor may break, and a caret range stays within one minor.
3. Read every changelog entry above the version the app had. Each one that opens with
   **Breaking:** shows its change as a diff, before and after: apply each one to the app.
4. A new version may move the `drizzle-orm` peer range: move the app's `drizzle-orm` into it.
   `pnpm db:check` then says when drizzle-kit wants the snapshots upgraded with `drizzle-kit up`.
5. An export marked `@deprecated` names its replacement in its doc comment, and goes away in a
   later minor. Replace each use; `typescript/no-deprecated` in the app's lint lists them.
6. Run the app's type check and tests, then the app.

The export docs sit in the Topic files, not in the README: what a link or a note places there,
under an export's name, is in the Topic file above that covers it, or in Setup or Errors.
