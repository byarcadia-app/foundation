---
name: byarcadia-app-database
description: Set up, use and upgrade @byarcadia-app/database, the on-device database of a byArcadia Expo Router app, Drizzle ORM over the app's expo-sqlite connection read through TanStack Query. The app opens the connection and passes it in; the Package turns on its pragmas, gates the tree on the migrations and a first-launch seed, builds the QueryClient options, and gives tests a database at the latest migration. Use when the app adds its database, a table, a query function, a mutation, a seed or a wipe; when it tests its queries; or when it bumps @byarcadia-app/database to a version with breaking changes.
---

# @byarcadia-app/database

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/database`. Its README sections below are copied from that version's
README.

## When to reach for it

- The app keeps relational data on the device, in one SQLite file, and reads it into React.
- The app adds a table, a query function, a hook over one, a seed or a wipe.
- The app's tests run its query functions on its own schema and migrations.

The app calls expo-sqlite itself in one place: its client file opens the connection. Every query
is Drizzle's own API, which the Package does not wrap. A setting or a flag belongs in the app's
key-value storage, such as `@byarcadia-app/storage`, not in a table; the seed's flag lives there.
The data stays on the device: the Package has no sync, backup, encryption or full-text search.

## Set it up in an Expo Router app

Take these steps in order; the sections below hold the code they put in the app.

1. Read the app first:
   - `package.json`, for `@byarcadia-app/database`, `drizzle-orm`, `drizzle-kit`,
     `@tanstack/react-query`, `expo-sqlite`, `@byarcadia-app/anti-slop` and
     `@byarcadia-app/error-reporting`;
   - every call of `openDatabaseSync`, `openDatabaseAsync` or `SQLiteProvider` today;
   - `babel.config.js`, `metro.config.js`, the root layout `src/app/_layout.tsx` and how it hides
     its splash screen, the app's storage registry and its error reporter.
2. Install with pnpm, as the Setup section below shows. expo-sqlite is a native module, so the
   development build needs a rebuild before it runs.
3. Write the schema under `src/db/schema/`. Every table carries `createdAt` and `updatedAt`.
4. Add `drizzle.config.ts`, the Babel plugin, the Metro extension and the two scripts, as the
   Migrations section shows. Run `pnpm db:generate`, and add `pnpm db:check` to the app's Gate.
5. Create `src/db/client.ts`: the one `openDatabaseSync`, `createDatabase` over it, and the app's
   `Db` type.
6. When the app ships default rows, add the seed's flag to the app's storage and write
   `src/db/seed.ts`. Its `run` deletes its own rows, named by fixed ids, then inserts them.
7. Render `MigrationGate` in the root layout, outside `QueryClientProvider`. Its `onError` reports
   through the app's error reporter and hides the splash screen on `"migrate"`; `renderError` is
   the app's own screen. With `@byarcadia-app/error-reporting`, add `db.migrate` and `db.seed` to
   the app's list of operations.
8. Create the app's `QueryClient` once, at module scope, from `queryClientOptions`. Render
   `QueryClientProvider`, and call `useAppStateFocus()` in the same component.
9. Mount the Drizzle Studio bridge behind `__DEV__`, outside the gate.
10. Turn on the three lint rules of the Lint section: two from `anti-slop`, one native.
11. Write a test of a query function on `openTestDb`, as the Testing section shows.
12. Run the app's type check, lint and tests, then the app.

<!-- README.md#setup -->

## Setup

The app installs expo-sqlite, opens its database once and passes the connection in. The Package
never imports expo-sqlite: the SDK's peer is all of `expo`, so the app installs it with
`pnpm expo install`, and its version follows the app's Expo SDK. Every other dependency installs
with `pnpm add`:

```bash
pnpm add @byarcadia-app/database drizzle-orm @tanstack/react-query
pnpm add -D drizzle-kit babel-plugin-inline-import
pnpm expo install expo-sqlite
```

```ts
// src/db/client.ts
import { createDatabase, type Db } from "@byarcadia-app/database";
import { openDatabaseSync } from "expo-sqlite";

import * as schema from "./schema";

/** The app's one connection: import `db`, never call `openDatabaseSync` a second time. */
export const sqlite = openDatabaseSync("my-app.db");

export const db = createDatabase(sqlite, schema);

/** What every query function takes first. */
export type AppDb = Db<typeof schema>;
```

`createDatabase(connection, schema)` runs two pragmas on the connection and returns the database
Drizzle's expo-sqlite driver builds over it, with the schema for relational queries:

- `PRAGMA foreign_keys = ON`. SQLite ships with foreign keys off, and the setting holds for one
  connection only: without it, an `onDelete: "cascade"` in the schema leaves the child rows behind.
- `PRAGMA journal_mode = WAL`. Each commit appends to the log, where the rollback journal copies
  pages out first. The mode sticks to the file.

It never opens a connection. The app keeps `sqlite` for what takes the connection itself, such as
Drizzle Studio's bridge in development (see [Drizzle Studio](#drizzle-studio)).

The Package declares `drizzle-orm` `^0.45.0`, `@tanstack/react-query` 5, `react` 19 and
`react-native` 0.86 or later as peers.
The `drizzle-orm` range admits one minor on purpose: the test database reproduces a driver shape
Drizzle owns (see [Testing](#testing)).

The Package ships ESM with type declarations. An app with a release-age gate lists
`@byarcadia-app/*` under `minimumReleaseAgeExclude` in its `pnpm-workspace.yaml`: one owner
publishes every byArcadia Package, and a fix to one releases the Packages that depend on it the same
day.

<!-- /README.md#setup -->

<!-- README.md#migrations -->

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

After each change to the schema, `pnpm db:generate` writes the next migration, and the app commits
it. A migration that has run on a device is never edited: Drizzle's migrator records it in
`__drizzle_migrations` and never runs it again. A change goes in a new migration.

Some changes make drizzle-kit recreate a table: a column's type, default, `notNull` or primary key,
a foreign key, or a `unique` or `check` constraint. It copies the rows into a new table, drops the
old one and renames the new one, between `PRAGMA foreign_keys=OFF` and `ON`. Drizzle's migrator
runs all the migrations in one transaction, where SQLite ignores both pragmas. With foreign keys
on, dropping a parent table would delete the children's rows, empty their reference, or fail the
migration, by each child's `onDelete`. So `MigrationGate` turns foreign keys off on the connection
before the migrations, and back on after them.

After the migrations, at each launch, the gate checks every foreign key. A row whose foreign key
names no row reaches `onError` with `"migrate"`, and so does a key SQLite cannot follow, such as one
that references a column without a unique index. The app opens either way. The report comes back at
each launch until the app's next migration fixes the rows.

Two settings bundle the `.sql` files into the app. Babel's `inline-import` plugin turns each
`.sql` import into the file's text, and Metro reads `.sql` as source. An app with no
`babel.config.js` writes one with `pnpm expo customize babel.config.js`, which also installs
`babel-preset-expo`:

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

```js
// metro.config.js
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

config.resolver.sourceExts.push("sql");

module.exports = config;
```

The app's Gate runs `pnpm db:check`. `drizzle-kit check` fails when two migrations name the same
parent snapshot. Two branches that each generate a migration leave that behind once both merge. It
fails too on a snapshot under `meta/` that is malformed or written by an older drizzle-kit. To fix
a collision, drop the migration that has run nowhere: its `.sql` file, its `meta/` snapshot and its
entry in `meta/_journal.json`. Then run `pnpm db:generate` again.

<!-- /README.md#migrations -->

<!-- README.md#the-migration-gate -->

## The migration gate

`MigrationGate` runs the app's migrations with Drizzle's Expo migrator, then the app's seed. It
renders nothing while they run, its children once they are done, and the app's `renderError(error)`
when a migration fails. It renders no UI of its own and provides no context: a screen imports `db`
from the app's client.

```tsx
// src/app/_layout.tsx
import { MigrationGate, queryClientOptions } from "@byarcadia-app/database";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";

import { DatabaseError } from "@/components/database-error";
import { db } from "@/db/client";
import migrations from "@/db/migrations/migrations";
import { seed } from "@/db/seed";
import { captureException } from "@/utils/error-reporter";

void SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient(queryClientOptions);

export default function RootLayout() {
  return (
    <MigrationGate
      db={db}
      migrations={migrations}
      seed={seed}
      onError={(cause, { operation }) => {
        captureException(cause, { operation: `db.${operation}` });
        if (operation === "migrate") {
          void SplashScreen.hideAsync();
        }
      }}
      renderError={(error) => <DatabaseError message={error.message} />}>
      <QueryClientProvider client={queryClient}>
        <Stack />
      </QueryClientProvider>
    </MigrationGate>
  );
}
```

- `migrations` is the default export of the `migrations.js` drizzle-kit writes (see
  [Migrations](#migrations)).
- The gate sits outside `QueryClientProvider`, so no query runs before the migration.
- `onError(cause, { operation })` is called once for each failure, with `operation` either
  `"migrate"` or `"seed"`. The app reports it with its own error reporting: the Package imports
  neither `error-reporting` nor `expo-splash-screen`.
- The gate reports a failed migration or a broken foreign key to `onError` before the error screen
  or the app's screens run their `useEffect` mount effects. A screen that mounts in the same React
  commit as the report runs its `useLayoutEffect` first. When `storage.read()` reads `false` as the gate
  mounts, a broken foreign key is reported before the app's screens mount: they mount after the
  seed has run.
- The app hides its splash screen in `onError` when a migration fails. The gate renders the error
  screen in place of the children, so the screen that hides the splash on a good start never
  mounts, and the native splash would stay up over the error screen.
- `renderError(error)` is the app's own screen, in its own words and styles. A failed migration
  leaves the database in an unknown state, so the gate never renders the children after one.
- Foreign keys are off while the migrations run. A broken foreign key the gate finds after them
  reaches `onError` with `"migrate"`, and the children render: the migrations have committed, so
  holding the app back would repeat at every launch (see [Migrations](#migrations)).

The seed writes the app's default rows on its first launch. Its flag lives in the app's storage,
not in the database, so the gate reads it before it touches a table, and the Package needs no
storage of its own:

```ts
// src/utils/storage.ts
export const { getStored, setStored } = createStorage(mmkv, {
  databaseSeeded: { key: "@my-app/database-seeded", schema: z.boolean(), default: false },
});
```

```ts
// src/db/seed.ts
import type { Seed } from "@byarcadia-app/database";
import { inArray } from "drizzle-orm";

import { getStored, setStored } from "@/utils/storage";

import type * as schema from "./schema";
import { lists } from "./schema";

/** Fixed ids name the seed's own rows. */
const defaultLists = [
  { id: 1, name: "Groceries" },
  { id: 2, name: "Chores" },
];
const defaultIds = defaultLists.map((list) => list.id);

export const seed: Seed<typeof schema> = {
  storage: {
    read: () => getStored("databaseSeeded"),
    write: (isSeeded) => {
      setStored("databaseSeeded", isSeeded);
    },
  },
  run: (tx) => {
    tx.delete(lists).where(inArray(lists.id, defaultIds)).run();
    tx.insert(lists).values(defaultLists).run();
  },
};
```

- The gate runs `run` once, after the migrations, inside one transaction, when `storage.read()`
  reads `false`. `run` is synchronous and ends each statement with `.run()`. It returns `undefined`, so
  an `async` function, whose writes would land after the commit, fails the type check.
- It calls `storage.write(true)` after the run, whether the run threw or not. A throw rolls the
  transaction back, reaches `onError` with `"seed"`, and the children render without the defaults:
  one bad row never blocks the app, nor runs again at each start.
- A `storage.write` that throws reaches `onError` with `"seed"` as well, and the children render: a
  flag that fails to write never leaves the app on its splash screen. When the run threw too,
  `onError` gets both throws, the run's first. If the flag still reads `false` at the next launch,
  the gate runs the seed again.
- `run` replaces its rows: it deletes them, then inserts them, so a second run leaves one copy. An
  insert-only `run` adds the default rows a second time when `storage.write` throws after the commit
  and the flag still reads `false` at the next launch.
- Fixed ids name the seed's rows, so the delete reaches them and never a row the person made. On a
  second run, a default row the person edited goes back to its default, and the rows that cascade
  from it go.
- From the second launch on, `storage.read()` reads `true` as the gate mounts, and the children render
  as soon as the migrations are done.

<!-- /README.md#the-migration-gate -->

<!-- README.md#errors -->

## Errors

The Package shows nothing of its own. Each failure lands in the app, which reports it, shows it, or
both:

| failure                                       | where it lands                                                                                                                                 | the app                                                     |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| a migration                                   | `renderError` builds the error screen; `onError` with `"migrate"` reports before the error screen paints or runs its `useEffect` mount effects | reports it, hides its splash screen, renders its own screen |
| a broken foreign key after the migrations     | `onError` with `"migrate"`; the children render                                                                                                | reports it and fixes the rows with its next migration       |
| the seed's run, or a flag that fails to write | `onError` with `"seed"`                                                                                                                        | reports it; the person sees the app without its defaults    |
| a read                                        | the query's `isError`, at once, as `retry` is `false`                                                                                          | renders something in place of the rows                      |
| a write the person started                    | the mutation's `onError`                                                                                                                       | reports it and shows a notice in its own words              |
| the wipe                                      | a throw at its caller, after the rollback                                                                                                      | reports it and tells the person nothing was deleted         |

A report carries one of the app's operations, such as `db.migrate`, and the error.

<!-- /README.md#errors -->

<!-- README.md#drizzle-studio -->

## Drizzle Studio

Drizzle Studio shows the database on the device in a browser, through Expo's dev tools plugin
`expo-drizzle-studio-plugin`. The app installs it and mounts its bridge in development:

```bash
pnpm expo install expo-drizzle-studio-plugin
```

```tsx
// src/components/drizzle-studio.tsx
import { useDrizzleStudio } from "expo-drizzle-studio-plugin";

import { sqlite } from "@/db/client";

/** A component, so the hook mounts behind `__DEV__` without breaking the rules of hooks. */
export function DrizzleStudio() {
  useDrizzleStudio(sqlite);

  return null;
}
```

```tsx
// src/app/_layout.tsx
export default function RootLayout() {
  return (
    <>
      {__DEV__ && <DrizzleStudio />}
      <MigrationGate db={db} migrations={migrations} onError={onError} renderError={renderError}>
        <QueryClientProvider client={queryClient}>
          <Stack />
        </QueryClientProvider>
      </MigrationGate>
    </>
  );
}
```

- The bridge takes the connection, `sqlite` from the app's client, not the Drizzle database.
- It sits outside the gate. A failed migration is when the database most needs a look, and the gate
  never renders its children after one.
- `__DEV__` is `false` in a release build, so the bridge never mounts there.
- `shift + m` in the terminal that runs `pnpm expo start` lists the dev tools plugins, Drizzle Studio
  among them. `drizzle-kit studio` has no file to open: the database lives on the device.

<!-- /README.md#drizzle-studio -->

## Add a table

1. Write the table in its own file under `src/db/schema/`, with `createdAt` and `updatedAt`, and
   export it from the schema's index.
2. Run `pnpm db:generate`, read the migration it writes, and commit it with its `meta/` files.
3. Write the table's query functions by the rules of the Query functions section, with a test of
   each on `openTestDb`.
4. Add the table's key factory and its hooks, and name the table in the invalidation of every write
   that reaches it, as the Reads section says.

<!-- README.md#query-functions -->

## Query functions

The app's query functions hold its SQL, and its hooks hold React, so a seed, a wipe or a test calls
a query function without a component. Each one follows five rules.

The database comes first, typed `Db`. A transaction satisfies `Db` too, so one function runs inside
and outside `db.transaction`:

```ts
// src/db/queries/items.ts
import type { AppDb } from "../client";
import { items } from "../schema";

export function addItem(db: AppDb, listId: number, title: string): void {
  db.insert(items).values({ listId, title }).run();
}
```

```ts
db.transaction((tx) => {
  addItem(tx, list.id, "Milk");
  addItem(tx, list.id, "Bread");
});
```

A write that can run inside a transaction is synchronous, and each statement ends in `.run()`.
Drizzle on expo-sqlite runs `BEGIN`, the callback and `COMMIT` in one synchronous block. An `async`
callback returns at its first `await`, so the commit lands before its statements run, and each
statement commits on its own. A statement without `.run()`, `.all()` or `.get()` runs only when it
is awaited, so inside a synchronous callback it never runs.

A read returns `null`, never `undefined`, for a missing row. TanStack Query fails a query whose
function returns `undefined`, and Drizzle's `.get()` returns `undefined` when no row matches:

```ts
// src/db/queries/items.ts
import { eq } from "drizzle-orm";

import type { AppDb } from "../client";
import { items, type Item } from "../schema";

export function getItem(db: AppDb, id: number): Item | null {
  return db.select().from(items).where(eq(items.id, id)).get() ?? null;
}
```

An update sets `updatedAt`. A column default fills it on insert only, so each update stamps it,
by hand as below, or through `$onUpdate(() => new Date())` on the column, which Drizzle applies
to every `update()`:

```ts
export function renameItem(db: AppDb, id: number, title: string): void {
  db.update(items).set({ title, updatedAt: new Date() }).where(eq(items.id, id)).run();
}
```

A set is replaced, never patched: one transaction deletes the rows that hold it, then inserts the
new ones. An empty set leaves none, and the insert is skipped, since Drizzle's `values()` refuses
an empty array:

```ts
export function replaceItemTags(db: AppDb, itemId: number, tagIds: readonly number[]): void {
  db.transaction((tx) => {
    tx.delete(itemTags).where(eq(itemTags.itemId, itemId)).run();
    if (tagIds.length > 0) {
      tx.insert(itemTags)
        .values(tagIds.map((tagId) => ({ itemId, tagId })))
        .run();
    }
  });
}
```

<!-- /README.md#query-functions -->

<!-- README.md#reads -->

## Reads

The app reads its rows into React through TanStack Query (ADR 0010). It creates its `QueryClient`
once, at module scope, from `queryClientOptions`, and renders `QueryClientProvider` itself,
with `useAppStateFocus()` in the same component. The Package has no provider component:

```tsx
// src/providers/query-provider.tsx
import { queryClientOptions, useAppStateFocus } from "@byarcadia-app/database";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

/** Module scope: a client made inside the component drops the whole cache on every remount. */
export const queryClient = new QueryClient(queryClientOptions);

export function QueryProvider({ children }: { children: ReactNode }) {
  useAppStateFocus();

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
```

Code outside React, such as a full wipe, imports `queryClient`; a hook inside the tree calls
`useQueryClient()`.

`queryClientOptions` sets:

- `retry: false` on queries. A local read that fails, on a missing table or a broken query, fails
  again the same way. TanStack Query's default retries it three times, 1, 2 and 4 seconds apart, so
  its error would show 7 seconds late. A screen reads `isError` and renders something; a mutation
  that can fail where the person sees it takes an `onError`.
- `staleTime: 0` on queries, TanStack Query's default, set on purpose: a cached read is stale at
  once, so a screen that mounts reads its rows again, and so does every mounted query when the app
  returns to the foreground. A local read costs little.
- `networkMode: "always"` on queries and mutations. The default, `"online"`, pauses both while
  `onlineManager` reports offline. SQLite needs no network: an app that wires `onlineManager` to
  NetInfo for a network API keeps reading and writing its database offline.

`useAppStateFocus()` sets TanStack Query's `focusManager` from React Native's `AppState`: focused
while the state is `active`, unfocused in any other state. React Native fires no
`visibilitychange`, so without it TanStack Query never learns the app came back, and a query that
went stale in the background keeps its old rows. It removes its listener on unmount. Mount it once.

### Invalidation

The app keeps a key factory per table, with `all` for everything in the table and `lists()` and
`detail(id)` under it. A list filtered by a parameter extends `lists()`, so it is invalidated with
it:

```ts
// src/db/hooks/query-keys.ts
export const itemKeys = {
  all: ["items"] as const,
  lists: () => [...itemKeys.all, "list"] as const,
  list: (listId: number) => [...itemKeys.lists(), listId] as const,
  detail: (id: number) => [...itemKeys.all, "detail", id] as const,
};
```

A write invalidates what it changed:

- A create invalidates the table's lists, `lists()`.
- An update invalidates the lists and the row's detail, `lists()` and `detail(id)`.
- A delete invalidates everything for the table, `all`.
- A write that reaches another table names that table too. A delete that cascades invalidates the
  child table. A key over an aggregate, such as a count or a `MAX`, is neither a list nor a
  detail, so every write that moves it names it.

A mutation's `onSuccess` starts its invalidation with `void` and does not return it. TanStack Query
waits for what `onSuccess` returns, so a returned `invalidateQueries` keeps `isPending` true until
every mounted query it matches has refetched, and a saving state waits on reads. `onSuccess`
returns its invalidation only when the caller waits for the refetched rows, such as a caller that
awaits `mutateAsync` and then reads them.

```ts
// src/db/hooks/use-delete-list.ts
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { db } from "../client";
import { deleteList } from "../queries/lists";
import { itemKeys, listKeys } from "./query-keys";

export function useDeleteList() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number) => {
      deleteList(db, id);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: listKeys.all });
      // The schema's `onDelete: "cascade"` deleted the list's items.
      void queryClient.invalidateQueries({ queryKey: itemKeys.all });
    },
  });
}
```

<!-- /README.md#reads -->

<!-- README.md#a-full-wipe -->

## A full wipe

A wipe, such as a settings button that deletes all data, deletes every row in one transaction, then
clears the query cache:

```ts
// src/utils/delete-all-data.ts
import { db } from "@/db/client";
import { items, lists } from "@/db/schema";
import { seed } from "@/db/seed";
import { queryClient } from "@/providers/query-provider";

export function deleteAllData(): void {
  db.transaction((tx) => {
    tx.delete(items).run();
    tx.delete(lists).run();
    seed.run(tx);
  });
  queryClient.clear();
}
```

- One transaction: a throw rolls back every delete, so the person keeps all of their data or none
  of it. The throw reaches the caller, which reports it and tells the person nothing was deleted.
- `queryClient.clear()` runs after the commit, and only when it committed. It drops every cached
  query and mutation, but a screen still mounted keeps the rows it shows until it renders again. So
  the caller then moves to a screen that mounts after the wipe, such as the app's first screen with
  `router.replace`, and its queries read the default rows alone.
- The seed's flag still reads `true`, so no later launch writes the defaults again. The wipe writes
  them itself: `seed.run(tx)` inside its transaction.

<!-- /README.md#a-full-wipe -->

<!-- README.md#lint -->

## Lint

[`@byarcadia-app/anti-slop`](https://github.com/byarcadia-app/foundation/tree/main/tools/anti-slop#readme)
0.6.0 or later holds two rules for the database, and oxlint's own `no-restricted-imports` holds the
third. The app installs anti-slop as that README's Setup says, and turns the three on:

```json
{
  "jsPlugins": ["@byarcadia-app/anti-slop"],
  "rules": {
    "anti-slop/no-database-open-outside-client": ["error", { "owner": "src/db/client.ts" }],
    "anti-slop/no-async-transaction-callback": "error",
    "no-restricted-imports": [
      "error",
      {
        "patterns": [
          {
            "group": ["drizzle-orm/expo-sqlite", "drizzle-orm/expo-sqlite/*"],
            "importNames": ["useLiveQuery"],
            "message": "Read through TanStack Query, not drizzle's `useLiveQuery`: a second reactive layer keeps a second cache."
          }
        ]
      }
    ]
  }
}
```

- `no-database-open-outside-client` reports expo-sqlite's `openDatabaseSync`, `openDatabaseAsync`
  and `SQLiteProvider` in any file but `owner`, the app's client. `owner` is a path from the app's
  root, `src/db/client.ts` by default. The rule resolves it against the directory lint runs in, so
  the app lints from its root. A second open with other options, or with
  `useNewConnection`, gets a second connection, without the pragmas `createDatabase` turned on.
- `no-async-transaction-callback` reports an `async` callback passed to a `transaction()` method:
  its statements run after the commit (see [Query functions](#query-functions)).
- `no-restricted-imports` with `importNames` reports Drizzle's `useLiveQuery`, and refuses a
  namespace import of the driver whole. The app reads through TanStack Query, and a second reactive
  layer over the same database keeps a second cache that disagrees with the first. The native rule
  does not see `require` or `await import()`.

<!-- /README.md#lint -->

<!-- README.md#testing -->

## Testing

`openTestDb(schema, migrationsFolder)` from `@byarcadia-app/database/testing` opens a fresh
database in memory, runs the app's migrations on it and returns `{ db, sqlite }`. The app's tests
run its own query functions on it, with no device and no mocks:

```ts
// src/db/queries/items.test.ts
import { join } from "node:path";

import { openTestDb } from "@byarcadia-app/database/testing";
import { describe, expect, it } from "vitest";

import * as schema from "../schema";
import { addItem } from "./items";

const migrationsFolder = join(import.meta.dirname, "../migrations");

describe("addItem", () => {
  it("adds an item to its list", async () => {
    const { db } = await openTestDb(schema, migrationsFolder);
    const list = db.insert(schema.lists).values({ name: "Groceries" }).returning().get();

    addItem(db, list.id, "Milk");

    expect(db.select({ title: schema.items.title }).from(schema.items).all()).toEqual([
      { title: "Milk" },
    ]);
  });
});
```

- Each call opens a new database, so a test starts empty and leaves nothing behind.
- It reads `meta/_journal.json` and the `.sql` files drizzle-kit writes into `migrationsFolder`,
  with Drizzle's own reader, and runs them in order: the tests run the migrations the device runs.
- Foreign keys are on, as `createDatabase` turns them on in the app, so a cascade behaves as it
  does on the device.
- A transaction inside a transaction runs in a savepoint, as on expo-sqlite: an inner one that
  throws rolls back only its own writes.
- `db` is a `Db` over the schema, so a query function takes it and its transactions without a
  cast. `sqlite` is the raw `node:sqlite` connection, for SQL a test runs past Drizzle.
- It runs on Node 24 or later, under Vitest or `node:test`: it imports no test runner.

The test database is `node:sqlite` dressed as the storage Drizzle's `durable-sqlite` driver
expects. That shape belongs to Drizzle, so a Drizzle minor may change it; Foundation's own tests
fail when it does, and the `drizzle-orm` peer range moves with a changeset.

<!-- /README.md#testing -->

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
