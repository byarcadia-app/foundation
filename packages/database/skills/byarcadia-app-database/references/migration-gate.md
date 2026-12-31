# The migration gate

Part of the `byarcadia-app-database` skill. Read it to render `MigrationGate` in the root layout and to seed the database.

## Contents

- [The migration gate](#the-migration-gate)
- [A file that does not open](#a-file-that-does-not-open)
- [The seed](#the-seed)

## The migration gate

`MigrationGate` runs the app's migrations with Drizzle's Expo migrator, then the app's seed. It
renders nothing while they run, its children once they are done, and the app's `renderError(error)`
when the file does not open or a migration fails. It renders no UI of its own and provides no
context: a screen imports `db` from the app's client.

```tsx
// src/app/_layout.tsx
import { MigrationGate } from "@byarcadia-app/database";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";

import { db } from "@/db/client";
import { DatabaseError } from "@/db/database-error";
import migrations from "@/db/migrations/migrations";
import { seed } from "@/db/seed";
import { captureException } from "@/infra/error-reporting";
import { QueryProvider } from "@/providers/query-provider";

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <MigrationGate
      db={db}
      migrations={migrations}
      seed={seed}
      onError={(cause, { operation }) => {
        captureException(cause, { operation });
        if (operation !== "seed") {
          void SplashScreen.hideAsync();
        }
      }}
      renderError={(error) => <DatabaseError message={error.message} />}>
      <QueryProvider>
        <Stack />
      </QueryProvider>
    </MigrationGate>
  );
}
```

- `migrations` is the default export of the `migrations.js` drizzle-kit writes (see
  [Migrations](migrations.md#migrations)).
- The gate sits outside `QueryProvider`, the app's `QueryClientProvider` ([Reads](reads.md#reads)), so no
  query runs before the migration.
- `onError(cause, { operation })` is called once for each failure, with `operation` one of `"open"`,
  `"migrate"` and `"seed"`. The app reports it with its own error reporting: the Package imports
  neither `error-reporting` nor `expo-splash-screen`.
- The gate reports a failed open, a failed migration or a broken foreign key to `onError` before the
  error screen or the app's screens run their `useEffect` mount effects.
- The app hides its splash screen in `onError` on `"open"` and `"migrate"`: the gate renders the error
  screen in place of the children, so the screen that hides the splash never mounts.
- `renderError(error)` is the app's own screen. A failed migration leaves the database in an
  unknown state, so the gate never renders the children after one.
- A broken foreign key the gate finds after a launch that applied a migration reaches `onError` with
  `"migrate"`, and the children render (see [Migrations](migrations.md#migrations)).

## A file that does not open

A damaged file, or one the app may not read, does not open. `createDatabase(() => openDatabaseSync(…))`
holds that failure instead of throwing it as the module loads, before any screen exists. The gate then
reports it with `"open"` and renders `renderError`. It runs no migration and no seed, and each query
throws that failure, or a `DrizzleError` with it as the `cause`.

- The connection stays open, and the error screen never closes it. A close makes SQLite write its log,
  the `-wal` file, into the damaged file and delete the log, so rows that could be saved may go.
- So the error screen offers no reload: `Updates.reloadAsync()` closes the connection too.
- A damaged file with a log beside it may open, since SQLite reads the log first. When the gate's own
  reads meet the damage, it reports them with `"migrate"`. When they do not, the app opens, and the
  first query that reads a damaged page throws. The gate runs no integrity check, which would read
  the whole file at each launch.
- When `openDatabaseSync` itself threw, there is no connection: `db.$client` only throws the reason.
- `createDatabase(connection, schema)`, over a connection the app has opened, throws at the call, and
  the gate hears nothing of it.

## The seed

The seed writes the app's default rows on its first launch. Its flag is an entry of the app's one storage registry,
not a row of the database:

```ts
// src/infra/storage/index.ts
export const { getStored, setStored } = createStorage(mmkv, {
  databaseSeeded: { key: "@my-app/database-seeded", schema: z.boolean(), default: false },
});
```

```ts
// src/db/seed.ts
import type { Seed } from "@byarcadia-app/database";
import { inArray } from "drizzle-orm";

import { getStored, setStored } from "@/infra/storage";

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
  reads `false`. `run` is synchronous and ends each statement with `.run()`; an `async` function
  fails the type check.
- It calls `storage.write(true)` after the run, whether the run threw or not. A throw rolls the
  transaction back, reaches `onError` with `"seed"`, and the children render without the defaults.
- A `storage.write` that throws reaches `onError` with `"seed"` as well, and the children render.
  When the run threw too, `onError` gets both throws, the run's first. If the flag still reads
  `false` at the next launch, the gate runs the seed again.
- `run` replaces its rows: it deletes them, then inserts them, so a second run leaves one copy.
  Fixed ids name the rows, so the delete reaches them and never a row the person made. A default
  row the person edited goes back to its default, and the rows that cascade from it go.
