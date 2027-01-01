---
"@byarcadia-app/database": minor
---

An app tests a migration over the rows an older version left. `openOlderTestDb`, from `@byarcadia-app/database/testing`, opens a database as the first `applied` migrations of the folder left it. Its `migrate` runs the rest as `MigrationGate` does on the device, with foreign keys off and a double-quoted name no column has read as text, and rejects with what the gate would report. `openTestDb` is the same. Nothing breaks.

```ts
const { db, sqlite, migrate } = await openOlderTestDb(schema, migrationsFolder, { applied: 3 });
sqlite.exec("INSERT INTO lists (id, name) VALUES (1, 'Groceries')");
await migrate();
```
