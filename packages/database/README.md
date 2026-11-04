# @byarcadia-app/database

The on-device database of an Expo app: one SQLite file, opened with
[expo-sqlite](https://docs.expo.dev/versions/latest/sdk/sqlite/) and queried with
[Drizzle ORM](https://orm.drizzle.team/) (ADR 0010). `createDatabase` turns on the pragmas of the
connection the app opens and returns its Drizzle database. `Db` types the app's query functions.
`MigrationGate` holds the app's tree back until its migrations, and a first-launch seed, have run.
`createQueryClientOptions` builds the options of the app's `QueryClient` for a local database, and
`useAppStateFocus` tells TanStack Query when the app returns to the foreground. `openTestDb`, from
the `./testing` entry, gives the app's tests a fresh database at its latest migration, on Node.

The code comes from Grateful Me at
[`7093192f`](https://github.com/byarcadia-app/grateful-me-app-v2/commit/7093192f12926283e78363b0402012cf8720e13a):
`src/db/client.ts`, `src/shared-components/providers/db-provider/db-provider.tsx`,
`src/db/hooks/use-seed-database.ts`,
`src/shared-components/providers/query-provider/query-provider.tsx`, the rules in
`docs/agents/db.md`, and `scripts/db-harness.mjs`. Grateful Me keeps its own copy.

## Setup

The app installs expo-sqlite, opens its database once and passes the connection in. The Package
never imports expo-sqlite: the SDK's peer is all of `expo`, so its version follows the app's Expo
SDK.

```bash
pnpm add @byarcadia-app/database drizzle-orm @tanstack/react-query
pnpm add -D drizzle-kit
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
Drizzle Studio's bridge in development.

A query function takes the database as its first parameter, typed `Db`. A transaction satisfies
`Db` too, so one function runs inside and outside `db.transaction`:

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

The Package declares `drizzle-orm` `^0.45.0`, `@tanstack/react-query` 5, `react` 19 and
`react-native` 0.86 or later as peers.
The `drizzle-orm` range admits one minor on purpose: the test database reproduces a driver shape
Drizzle owns (see [Testing](#testing)).

The Package ships ESM with type declarations. An app with a release-age gate lists
`@byarcadia-app/*` under `minimumReleaseAgeExclude` in its `pnpm-workspace.yaml`: one owner
publishes every byArcadia Package, and a fix to one releases the Packages that depend on it the same
day.

## The migration gate

`MigrationGate` runs the app's migrations with Drizzle's Expo migrator, then the app's seed. It
renders nothing while they run, its children once they are done, and the app's `renderError(error)`
when a migration fails. It renders no UI of its own and provides no context: a screen imports `db`
from the app's client.

```tsx
// src/app/_layout.tsx
import { createQueryClientOptions, MigrationGate } from "@byarcadia-app/database";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";

import { DatabaseError } from "@/components/database-error";
import { db } from "@/db/client";
import migrations from "@/db/migrations/migrations";
import { seed } from "@/db/seed";
import { captureException } from "@/utils/error-reporter";

void SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient(createQueryClientOptions());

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

- `migrations` is the default export of the `migrations.js` drizzle-kit writes beside the `.sql`
  files under `driver: "expo"`.
- The gate sits outside `QueryClientProvider`, so no query runs before the migration.
- `onError(cause, { operation })` is called once for each failure, with `operation` either
  `"migrate"` or `"seed"`. The app reports it with its own error reporting: the Package imports
  neither `error-reporting` nor `expo-splash-screen`.
- The app hides its splash screen in `onError` when a migration fails. The gate renders the error
  screen in place of the children, so the screen that hides the splash on a good start never
  mounts, and the native splash would stay up over the error screen.
- `renderError(error)` is the app's own screen, in its own words and styles. A failed migration
  leaves the database in an unknown state, so the gate never renders the children after one.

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

import { getStored, setStored } from "@/utils/storage";

import type * as schema from "./schema";
import { lists } from "./schema";

export const seed: Seed<typeof schema> = {
  isSeeded: () => getStored("databaseSeeded"),
  markSeeded: () => {
    setStored("databaseSeeded", true);
  },
  run: (tx) => {
    tx.insert(lists)
      .values([{ name: "Groceries" }, { name: "Chores" }])
      .run();
  },
};
```

- The gate runs `run` once, after the migrations, inside one transaction, when `isSeeded()` reads
  `false`. `run` is synchronous and ends each statement with `.run()`. It returns `undefined`, so
  an `async` function, whose writes would land after the commit, fails the type check.
- It calls `markSeeded()` after the run, whether the run threw or not. A throw rolls the
  transaction back, reaches `onError` with `"seed"`, and the children render without the defaults:
  one bad row never blocks the app, nor runs again at each start.
- A `markSeeded()` that throws reaches `onError` with `"seed"` as well, and the children render: a
  flag that fails to write never leaves the app on its splash screen. When the run threw too,
  `onError` gets both throws, the run's first. If the flag still reads `false` at the next launch,
  the gate runs the seed again.
- From the second launch on, `isSeeded()` reads `true` as the gate mounts, and the children render
  as soon as the migrations are done.

## Reads

The app reads its rows into React through TanStack Query (ADR 0010). It creates its `QueryClient`
once, at module scope, from `createQueryClientOptions()`, and renders `QueryClientProvider` itself,
with `useAppStateFocus()` in the same component. The Package has no provider component:

```tsx
// src/providers/query-provider.tsx
import { createQueryClientOptions, useAppStateFocus } from "@byarcadia-app/database";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

/** Module scope: a client made inside the component drops the whole cache on every remount. */
export const queryClient = new QueryClient(createQueryClientOptions());

export function QueryProvider({ children }: { children: ReactNode }) {
  useAppStateFocus();

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
```

Code outside React, such as a full wipe, imports `queryClient`; a hook inside the tree calls
`useQueryClient()`.

`createQueryClientOptions()` sets:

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

### Query functions

A query function returns `null`, never `undefined`, for a missing row. TanStack Query fails a query
whose function returns `undefined`, and Drizzle's `.get()` returns `undefined` when no row matches:

```ts
// src/db/queries/items.ts
import { eq } from "drizzle-orm";

import type { AppDb } from "../client";
import { items, type Item } from "../schema";

export function getItem(db: AppDb, id: number): Item | null {
  return db.select().from(items).where(eq(items.id, id)).get() ?? null;
}
```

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

## License

MIT
