# @byarcadia-app/database

The on-device database of an Expo app: one SQLite file, opened with
[expo-sqlite](https://docs.expo.dev/versions/latest/sdk/sqlite/) and queried with
[Drizzle ORM](https://orm.drizzle.team/) (ADR 0010). `createDatabase` turns on the pragmas of the
connection the app opens and returns its Drizzle database. `Db` types the app's query functions.
`openTestDb`, from the `./testing` entry, gives the app's tests a fresh database at its latest
migration, on Node.

The code comes from Grateful Me at
[`7093192f`](https://github.com/byarcadia-app/grateful-me-app-v2/commit/7093192f12926283e78363b0402012cf8720e13a):
`src/db/client.ts` and `scripts/db-harness.mjs`. Grateful Me keeps its own copy.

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

The Package declares `drizzle-orm` `^0.45.0`, `@tanstack/react-query` 5 and `react` 19 as peers.
The `drizzle-orm` range admits one minor on purpose: the test database reproduces a driver shape
Drizzle owns (see [Testing](#testing)).

The Package ships ESM with type declarations. An app with a release-age gate lists
`@byarcadia-app/*` under `minimumReleaseAgeExclude` in its `pnpm-workspace.yaml`: one owner
publishes every byArcadia Package, and a fix to one releases the Packages that depend on it the same
day.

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
