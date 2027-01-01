# Testing

Part of the `byarcadia-app-database` skill. Read it to test a query function on `openTestDb`, or a migration on `openOlderTestDb`.

## Contents

- [Testing](#testing)
- [A migration over old rows](#a-migration-over-old-rows)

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

## A migration over old rows

`openOlderTestDb(schema, migrationsFolder, { applied })` opens a fresh database as the first `applied`
migrations of the folder left it, and returns `{ db, sqlite, migrate }`. A test writes the rows an
older version of the app left, runs `migrate` and reads what became of them:

```ts
// src/db/migrations.test.ts
import { join } from "node:path";

import { openOlderTestDb } from "@byarcadia-app/database/testing";
import { expect, it } from "vitest";

import * as schema from "./schema";

const migrationsFolder = join(import.meta.dirname, "migrations");

it("leaves the items of an older app open", async () => {
  // The second migration adds `items.done`.
  const { db, sqlite, migrate } = await openOlderTestDb(schema, migrationsFolder, {
    applied: 1,
  });
  sqlite.exec(`
    INSERT INTO lists (id, name) VALUES (1, 'Groceries');
    INSERT INTO items (list_id, title) VALUES (1, 'Milk');
  `);

  await migrate();

  expect(db.select({ done: schema.items.done }).from(schema.items).all()).toEqual([
    { done: false },
  ]);
});
```

- `applied` counts from the start of the journal: 1 stops after `0000`, so `0001` is the first
  that `migrate` runs. A count the folder does not hold rejects with a `RangeError`.
- Write and read the old rows through `sqlite`: `db` names the columns of the latest schema, which
  the older tables may lack.
- `migrate` runs every migration the database lacks as `MigrationGate` does on the device, with
  Drizzle's Expo migrator and foreign keys off, so a table drizzle-kit recreates keeps the rows that
  point at it. A second call runs none.
- A double-quoted name that no column has is text here, as it is on the device; on `openTestDb` it
  throws. drizzle-kit's copy of a table names every new column that way: when one migration recreates
  a table and adds a column to it, each old row gets the column's name as its value. Edit the `SELECT`
  of that migration before it ships, and read the column in the test.
- It rejects with what the gate reports as `"migrate"`: a migration that fails, which rolls back every
  one of that run, or a foreign key the run broke, whose rows stay.
