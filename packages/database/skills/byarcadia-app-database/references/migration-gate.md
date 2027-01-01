# The migration gate

Part of the `byarcadia-app-database` skill. Read it to render `MigrationGate` in `src/db/database-gate.tsx`, to seed the database, and to handle a file that does not open or a WAL that has lost its file.

## Contents

- [The migration gate](#the-migration-gate)
- [A file that does not open](#a-file-that-does-not-open)
- [A WAL without its file](#a-wal-without-its-file)
- [The seed](#the-seed)

## The migration gate

`MigrationGate` runs the app's migrations with Drizzle's Expo migrator, then the app's seed. It
renders nothing while they run, its children once they are done, and the app's `renderError(error)`
when the file does not open or a migration fails. It renders no UI of its own and provides no
context: a screen imports `db` from `@/db`.

```tsx
// src/db/database-gate.tsx
import { MigrationGate } from "@byarcadia-app/database";
import * as SplashScreen from "expo-splash-screen";
import type { ReactNode } from "react";

import { captureException } from "@/infra/error-reporting";

import { db } from "./client";
import { DatabaseError } from "./database-error";
import migrations from "./migrations/migrations";
import { seed } from "./seed";

/** Holds the tree back until the database is migrated; sits outside the query provider. */
export function DatabaseGate({ children }: { children: ReactNode }) {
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
      renderError={() => <DatabaseError />}>
      {children}
    </MigrationGate>
  );
}
```

The folder is entered through its index, so the root layout imports the gate from `@/db`:

```ts
// src/db/index.ts
export { db } from "./client";
export { DatabaseGate } from "./database-gate";
export { seed } from "./seed";
```

```tsx
// src/app/_layout.tsx
import { Stack } from "expo-router";

import { DatabaseGate } from "@/db";
import { QueryProvider } from "@/providers/query-provider";

export default function RootLayout() {
  return (
    <DatabaseGate>
      <QueryProvider>
        <Stack />
      </QueryProvider>
    </DatabaseGate>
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
- `renderError(error)` is the app's own screen, in the app's words: `error.message` is SQLite's, for the
  report alone. A failed migration leaves the database in an unknown state, so the gate never renders the children after one.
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
- When `openDatabaseSync` itself threw, or never ran, there is no connection, and `db.$client` stands
  in for it: `getFirstSync` answers `null`, and every other call throws. So a unit that reads the
  connection once as it loads still loads, and the gate can draw the error screen. That `null` does
  not say the database is empty: delete nothing on its word.
- A damaged file that did open keeps its connection as `db.$client`, and each read of it throws
  SQLite's error. A unit that reads it as it loads catches that throw, or the app stops there.
- `createDatabase(connection, schema)`, over a connection the app has opened, throws at the call, and
  the gate hears nothing of it.

## A WAL without its file

SQLite keeps the last rows in the WAL, the `-wal` file, until it copies them into the database file.
When that file is gone or empty, SQLite takes it for a new database: the first read deletes the WAL,
and the last rows with it, without an error. The Package imports no file module, so it can look first
only when the app passes `fileSize`, here over expo-file-system (`pnpm expo install expo-file-system`):

```ts
// src/db/client.ts
import { createDatabase } from "@byarcadia-app/database";
import { File, Paths } from "expo-file-system";
import { openDatabaseSync } from "expo-sqlite";

import * as schema from "./schema";

const DATABASE = "my-app.db";

/** The app's one connection: import `db`, never call `openDatabaseSync` a second time. */
export const db = createDatabase(() => openDatabaseSync(DATABASE), schema, {
  // expo-sqlite keeps its files in the `SQLite` folder of the documents.
  fileSize: (suffix) => new File(Paths.document, "SQLite", `${DATABASE}${suffix}`).size,
});
```

- `fileSize(suffix)` returns the bytes of the database file for `""` and of its WAL for `"-wal"`, and
  0 for a file that is not there, as the `size` of expo-file-system's `File` does.
- `createDatabase` calls it before it opens anything. A WAL with bytes beside a file that is gone or
  empty is a file that does not open: the gate reports it with `"open"` and draws `renderError`, and
  SQLite never sees either file. Each launch ends there until the files change. An app that offers a
  new database, once the person agrees, moves the `-wal` file away with its file module before
  `createDatabase` runs: `deleteDatabaseSync` throws for a database file that is gone.
- The first launch, with neither file, opens a new database, and so does an empty WAL, which holds no
  row.
- A `fileSize` that throws is a failed open too: nothing says that the WAL is safe. The `size` of
  expo-file-system's `File` never throws, and reads 0 for a size it cannot read.
- A path to another folder reads 0 twice, and the guard never acts. An app that passes
  `openDatabaseSync` a `directory` reads the sizes there.
- Over a connection the app has opened, `createDatabase(connection, schema, { fileSize })` throws
  both failures before its first read, so the WAL stays.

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
