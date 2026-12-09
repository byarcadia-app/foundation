# Lint and testing

Part of the `byarcadia-app-database` skill. Read it to turn on the lint rules a query function needs, or to test a query function on `openTestDb`.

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
  root, `src/db/client.ts` by default, so the app lints from its root. A second connection has
  none of the pragmas `createDatabase` turned on.
- `no-async-transaction-callback` reports an `async` callback passed to a `transaction()` method
  (see Query functions).
- `no-restricted-imports` with `importNames` reports Drizzle's `useLiveQuery`, and refuses a
  namespace import of the driver whole. The app reads through TanStack Query. The native rule does
  not see `require` or `await import()`.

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

<!-- /README.md#testing -->
