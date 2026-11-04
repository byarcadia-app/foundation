---
"@byarcadia-app/database": minor
---

First release. `createDatabase(connection, schema)` turns on foreign keys and WAL on the
connection the app opens with expo-sqlite, and returns its Drizzle database. `Db` types the app's
query functions, and a transaction and the test database satisfy it too. `MigrationGate` renders
the app's tree once its migrations and an optional first-launch seed have run, reports a failure
to the app's `onError` with `"migrate"` or `"seed"`, and renders the app's `renderError` for a
failed migration. `createQueryClientOptions()` builds the app's `QueryClient` options for a local
database, and `useAppStateFocus()` tells TanStack Query when the app returns to the foreground.
`openTestDb(schema, migrationsFolder)`, from the `./testing` entry, opens a fresh database at the
app's latest migration on Node. The Package ships the agent skill `byarcadia-app-database`.
