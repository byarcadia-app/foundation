---
"@byarcadia-app/database": patch
---

`MigrationGate` runs the migrations with foreign keys off on the connection, and turns them back on
after, so a migration in which drizzle-kit recreates a parent table keeps its children's rows.
Inside Drizzle's migration transaction SQLite ignores the `PRAGMA foreign_keys=OFF` drizzle-kit
writes, and with foreign keys on, dropping the parent deletes the children's rows, empties their
reference, or fails the migration, by each child's `onDelete`. Once the migrations commit, the gate
checks every foreign key and reports a broken one to `onError` with `"migrate"`; the children still
render.
