# @byarcadia-app/database

## 0.1.1

### Patch Changes

- 5637a25: `MigrationGate` reports a failed migration or a broken foreign key to `onError` before the error
  screen or the app's screens run their `useEffect` mount effects. Their `useLayoutEffect`s still run
  first.

## 0.1.0

### Minor Changes

- b520dd4: First release. `createDatabase(connection, schema)` turns on foreign keys and WAL on the
  connection the app opens with expo-sqlite, and returns its Drizzle database. `Db` types the app's
  query functions, and a transaction and the test database satisfy it too. `MigrationGate` renders
  the app's tree once its migrations and an optional first-launch seed have run, reports a failure
  to the app's `onError` with `"migrate"` or `"seed"`, and renders the app's `renderError` for a
  failed migration. `createQueryClientOptions()` builds the app's `QueryClient` options for a local
  database, and `useAppStateFocus()` tells TanStack Query when the app returns to the foreground.
  `openTestDb(schema, migrationsFolder)`, from the `./testing` entry, opens a fresh database at the
  app's latest migration on Node. The Package ships the agent skill `byarcadia-app-database`.

### Patch Changes

- 42e79db: `MigrationGate` runs the migrations with foreign keys off on the connection, and turns them back on
  after. A migration in which drizzle-kit recreates a parent table keeps its children's rows. Drizzle's
  migrator runs the migrations in one transaction, and there SQLite ignores the
  `PRAGMA foreign_keys=OFF` drizzle-kit writes. With foreign keys on, dropping the parent deletes the
  children's rows, empties their reference, or fails the migration, by each child's `onDelete`.

  After the migrations, at each launch, the gate checks every foreign key. A broken one reaches
  `onError` with `"migrate"`, and the children still render.
