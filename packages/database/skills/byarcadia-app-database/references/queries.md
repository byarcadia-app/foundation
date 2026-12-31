# Query functions and new tables

Part of the `byarcadia-app-database` skill. Read it to write a query function, to run a write on a timer or to add a table.

## Contents

- [Query functions](#query-functions)
- [A query that repeats](#a-query-that-repeats)
- [Add a table](#add-a-table)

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

A write that can run inside a transaction is synchronous, and each statement ends in `.run()`. An
`async` callback commits before its statements run, and a statement without `.run()`, `.all()` or
`.get()` never runs inside a synchronous callback.

A read returns `null`, never `undefined`, for a missing row: TanStack Query fails a query that
returns `undefined`.

```ts
// src/db/queries/items.ts
import { eq } from "drizzle-orm";

import type { AppDb } from "../client";
import { items, type Item } from "../schema";

export function getItem(db: AppDb, id: number): Item | null {
  return db.select().from(items).where(eq(items.id, id)).get() ?? null;
}
```

An update sets `updatedAt`: a column default fills it on insert only. Stamp it by hand as below, or
through `$onUpdate(() => new Date())` on the column:

```ts
export function renameItem(db: AppDb, id: number, title: string): void {
  db.update(items).set({ title, updatedAt: new Date() }).where(eq(items.id, id)).run();
}
```

A set is replaced, never patched: one transaction deletes the rows that hold it, then inserts the
new ones. An empty set skips the insert, since Drizzle's `values()` refuses an empty array:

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

## A query that repeats

A query frees its statement once it has run, or has thrown, and `db.transaction` frees its `begin`,
`commit` and `rollback`. So a write on a timer, a sensor or each keystroke holds no memory, and a
query function needs nothing more.

A statement made with `.prepare()` saves SQLite from reading the same SQL again on each run. It may
stay in memory until the connection closes, so the app prepares it once and keeps it, never on each
run. The query function that prepares it returns the function that runs it:

```ts
// src/db/queries/samples.ts
import { sql } from "drizzle-orm";

import type { AppDb } from "../client";
import { samples } from "../schema";

/** Call it once: the statement stays for as long as the database is open. */
export function prepareAddSample(db: AppDb): (value: number) => void {
  const statement = db
    .insert(samples)
    .values({
      value: sql.placeholder("value"),
      createdAt: sql.placeholder("now"),
      updatedAt: sql.placeholder("now"),
    })
    .prepare();

  return (value) => {
    statement.run({ value, now: new Date() });
  };
}
```

```ts
// src/modules/recorder/record-sample.ts
let addSample: ReturnType<typeof prepareAddSample> | undefined;

export function recordSample(value: number): void {
  addSample ??= prepareAddSample(db);
  addSample(value);
}
```

- What changes from run to run is a `sql.placeholder`. `$defaultFn` and `$onUpdate` run when the
  statement is prepared, not when it runs: without a placeholder, each row gets the time stamp of
  the first.
- The first write prepares it, not the module: on a first launch the module loads before
  `MigrationGate` creates the table, and SQLite refuses a statement on a table that is not there.

## Add a table

1. Write the table in its own file under `src/db/schema/`, with `createdAt` and `updatedAt`, and
   export it from the schema's index.
2. Run `pnpm db:generate`, read the migration it writes, and commit it with its `meta/` files.
3. Write the table's query functions by the rules of the Query functions section above, with a test of
   each on `openTestDb`.
4. Add the table's key factory and its hooks, and name the table in the invalidation of every write
   that reaches it, as [Invalidation](reads.md#invalidation) says.
