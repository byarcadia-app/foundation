---
"@byarcadia-app/database": patch
---

`MigrationGate` runs the migrations with foreign keys off on the connection, and turns them back on
after. A migration in which drizzle-kit recreates a parent table keeps its children's rows. Drizzle's
migrator runs the migrations in one transaction, and there SQLite ignores the
`PRAGMA foreign_keys=OFF` drizzle-kit writes. With foreign keys on, dropping the parent deletes the
children's rows, empties their reference, or fails the migration, by each child's `onDelete`.

After the migrations, at each launch, the gate checks every foreign key. A broken one reaches
`onError` with `"migrate"`, and the children still render.
