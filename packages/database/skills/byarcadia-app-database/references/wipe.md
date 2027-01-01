# A full wipe

Part of the `byarcadia-app-database` skill. Read it to delete all of the person's data.

## wipeDatabase

`wipeDatabase(db, { reseed? })` deletes every row of every table but Drizzle's applied migrations,
and the bytes of those rows. It is synchronous and returns nothing:

```ts
// src/modules/settings/delete-all-data.ts
import { wipeDatabase } from "@byarcadia-app/database";

import { db, seed } from "@/db";
import { queryClient } from "@/infra/query-client";

export function deleteAllRows(): void {
  wipeDatabase(db, { reseed: seed.run });
  queryClient.clear();
}
```

`src/db/index.ts` exports what the other folders import, here `db` and `seed`.

| parameter | type                                   |                                                             |
| --------- | -------------------------------------- | ----------------------------------------------------------- |
| `db`      | `Db<typeof schema>`                    | the app's database, never a transaction                     |
| `reseed`  | `(tx: Db<typeof schema>) => undefined` | writes the default rows in the wipe's transaction; optional |

1. In one transaction it empties the tables, then calls `reseed`. It reads the tables from the file,
   so a new table needs no line here. SQLite's own counters and statistics go too: ids start at 1.
2. It runs `VACUUM`, which writes the file anew: a deleted row's text stays in the file until then.
3. It truncates the WAL, which still holds the text of earlier writes.

Foreign keys are off while it runs and on again after it, so neither the order of the tables nor
`onDelete: "restrict"` stops it. After `reseed` it checks every foreign key, and a row that names no
row throws.

## When it throws

- Before the commit, in a delete, at a trigger that keeps a row, in `reseed` or in its foreign keys, every row is still there.
- After it, in `VACUUM` or at the WAL, the rows are gone and their bytes may be on the disk. A
  second run clears them.
- The throw does not say which of the two it is. The app reports it, tells the person that the
  deletion did not finish, and lets them run it again.
- `VACUUM` needs free space for a copy of what is left, and fails while a statement of the
  connection still runs: one the app made with expo-sqlite itself and read halfway, or a
  `.prepare()` of a query that returns rows, run with `.run()`. Read those with `.all()`.
- The WAL stays while another connection reads the database, such as a second one the app opened.
  `wipeDatabase` throws then rather than leave the text on the disk in silence.
- A call inside `db.transaction` throws, and that transaction rolls back.

## The default rows

An app with a first-launch seed takes one of two ways:

- Pass `seed.run` as `reseed`. The seed's flag stays `true`, and the default rows are there at once.
- Leave `reseed` out and remove the seed's flag from the app's storage, before the app restarts:
  `MigrationGate` then seeds at the next launch. A deletion that fails between the two leaves the app
  without its default rows, so prefer the first way.

## The screens

`queryClient.clear()` runs after the wipe. A screen still mounted keeps its rows until it renders
again, so the caller then restarts the app, or moves to a screen that mounts after the wipe, such as
the app's first screen with `router.replace`.

## A full-text table

`wipeDatabase` empties an FTS5 table that keeps its own text or indexes a table of the app. It cannot
empty a contentless one (`content=''`), and throws. A delete leaves the words of an FTS5 table in its index. Rebuild the index in `reseed`, once its rows
are gone:

```ts
wipeDatabase(db, {
  reseed: (tx) => {
    tx.run("INSERT INTO notes_search(notes_search) VALUES ('rebuild')");
  },
});
```
