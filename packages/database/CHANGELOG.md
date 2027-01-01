# @byarcadia-app/database

## 0.7.2

### Patch Changes

- 2831651: The samples of the Package skills use the small helpers the Starter holds over an app's reads and writes: `useWrite` in `src/db/hooks/`, `useReportedError` in `src/infra/error-reporting/` and `readsAsOne` in `src/infra/query-client/`. Each sample also says how an app without them writes its own.

  Nothing breaks, and an app changes nothing.

## 0.7.1

### Patch Changes

- b29b22b: The README and the Package skill agree with an app made from the Starter, so a sample pasted into one passes its lint and its folder test. The setup of payments wires RevenueCat in `src/infra/payments/`, the setup of error-reporting starts Sentry in `src/infra/error-reporting/init.ts`, and the samples read keys from `src/config/env.ts`. `@/localization` exports the instance as `i18n`. Deleting all data is one deletion, of `@byarcadia-app/storage`: the wipe of the database is a step of it, and it keeps the analytics switch. The database's error screen shows the app's own words.

  Nothing breaks, and an app changes nothing.

## 0.7.0

### Minor Changes

- bc9f75a: An app tests a migration over the rows an older version left. `openOlderTestDb`, from `@byarcadia-app/database/testing`, opens a database as the first `applied` migrations of the folder left it. Its `migrate` runs the rest as `MigrationGate` does on the device, with foreign keys off and a double-quoted name no column has read as text, and rejects with what the gate would report. `openTestDb` is the same. Nothing breaks.

  ```ts
  const { db, sqlite, migrate } = await openOlderTestDb(schema, migrationsFolder, { applied: 3 });
  sqlite.exec("INSERT INTO lists (id, name) VALUES (1, 'Groceries')");
  await migrate();
  ```

- bc9f75a: An app keeps the last rows of a database whose file is gone or empty. SQLite takes such a file for a new database and deletes the WAL beside it, with the rows in it and without an error. Pass `createDatabase` the size of its files, and it looks before it opens anything. Such a WAL is then a file that does not open: nothing touches it, and `MigrationGate` reports it with `"open"` and draws `renderError`. An app that passes no `fileSize` runs as before. Nothing breaks.

  ```ts
  import { File, Paths } from "expo-file-system";

  export const db = createDatabase(() => openDatabaseSync("my-app.db"), schema, {
    fileSize: (suffix) => new File(Paths.document, "SQLite", `my-app.db${suffix}`).size,
  });
  ```

  When nothing was opened, `getFirstSync` of `db.$client` answers `null`. It was missing there, so a unit that read the connection once as it loaded stopped the app before the error screen.

### Patch Changes

- 9ba4de8: The skills close what a new app met by hand. Nothing breaks.

  - `byarcadia-app-design`: a screen is done once it was seen where it is tightest, on the smallest iPhone, in the longest language and at the largest text size.
  - `byarcadia-app-stack-rules`: one line for each Package says when to install it, since a Package that is not installed brings no skill.
  - `byarcadia-app-app-setup` and `byarcadia-app-release` say when to set `EXPO_PUBLIC_APP_STORE_ID`, without which Settings shows no Rate and no Share, and `byarcadia-app-polish` takes the lowest iOS from `ios.deploymentTarget`.
  - `byarcadia-app-storage` lists what "Delete all data" forgets: files made for a share, files still being made, and iCloud copies that show up later.
  - The samples of `byarcadia-app-database`, `byarcadia-app-storage` and `byarcadia-app-ui` import the database through `@/db`, as the Layers ask, and the migration gate stands in `src/db/database-gate.tsx`.

## 0.6.0

### Minor Changes

- d58ce70: **Breaking:** the `onError` of `MigrationGate` hears a third operation, `"open"`. An app that keeps `createDatabase(sqlite, schema)` never receives it and runs as before; one that types its operations adds the name:

  ```diff
  - type Operation = "migrate" | "seed";
  + type Operation = "open" | "migrate" | "seed";
  ```

  A database file that does not open shows the app's error screen in place of a crash at each start. Pass `createDatabase` the function that opens the connection. A file SQLite refuses to open, damaged or one the app may not read, then reaches `onError` with `"open"` and `renderError`, and the connection stays open, so SQLite changes neither the file nor its log. Hide the splash screen on `"open"` too, or it covers the error screen:

  ```diff
  - export const sqlite = openDatabaseSync("my-app.db");
  - export const db = createDatabase(sqlite, schema);
  + export const db = createDatabase(() => openDatabaseSync("my-app.db"), schema);
  ```

  ```diff
  - if (operation === "migrate") {
  + if (operation !== "seed") {
      void SplashScreen.hideAsync();
    }
  ```

  What takes the connection itself, such as Drizzle Studio's bridge, reads it from `db.$client`.

### Patch Changes

- d275dba: An app that writes often no longer grows in memory with each write. `createDatabase` returns a database that frees the statement of each query once it has run or thrown, the `begin`, `commit` and `rollback` of `db.transaction` among them. Drizzle's own session frees none until the connection closes. A statement made with `.prepare()` stays with its owner: make it once, not on each run.

## 0.5.0

### Minor Changes

- 2240bee: `wipeDatabase(db, { reseed? })` deletes all of the person's rows and their bytes. It empties every
  table but the applied migrations and writes the default rows in one transaction, then runs `VACUUM`
  and truncates the WAL, so the deleted text is in neither file. A full-text index needs a rebuild in `reseed`. A throw before the commit keeps every
  row. After a later one the rows are gone, and it can run again.

  ```ts
  wipeDatabase(db, { reseed: seed.run });
  queryClient.clear();
  ```

## 0.4.4

### Patch Changes

- 6c8e7d5: Vite+ 1.11.1 builds the published files. Their declarations hold the same types, with the imports in another order.

## 0.4.3

### Patch Changes

- 004169e: Each export is documented in a Topic file of the Package skill, under
  `skills/byarcadia-app-database/references/`. The README is the entry page: its Exports table links each export to its docs.

## 0.4.2

### Patch Changes

- 44db052: The `byarcadia-app-app-setup` skill names the newest SDK 58 template version in place of a `sdk-58` tag the template lacks, drops the `metro.config.js` directives a fresh install reports as unused, imports Sentry from `init` as Daylight Arc does, and adds a step for the hooks, the workflows, the shared `.claude/settings.json`, the acknowledgements and the Gate a new app takes on day one, each Step with when it joins. It says which docs an app writes and which it links: a stack ADR is cited from foundation, never copied. The `database` README and the skill wire the database with the app's first table.

## 0.4.1

### Patch Changes

- 1e4d86e: The npm page links to the repository's issues, where a bug or a change is reported. The release carries npm provenance: the registry shows the commit and the workflow run it was built from.

## 0.4.0

### Minor Changes

- f1ff60d: New `@byarcadia-app/database/metro` entry. `withMigrations(config, { migrations })` adds `sql` to a Metro config's `resolver.sourceExts` and a hash of the migrations folder to its `cacheVersion`, so an edited migration reaches the bundle instead of a cached `migrations.js`. It runs on Node, returns a new config and sits inside the app's other Metro wrappers. The README and the Package skill show the `metro.config.js` and the one `babel.config.js` line the app keeps.

## 0.3.3

### Patch Changes

- c0a287c: The Package skill's description leads with its trigger. The `MigrationGate` example passes the Package's own operation, `"migrate"` or `"seed"`, straight to `captureException`.
- 63c1a8c: The Package skill is 500 lines or fewer. Its migration gate, Drizzle Studio, lint and testing sections live in `skills/byarcadia-app-database/references/`, each behind one line in `SKILL.md` that says when to open it. A README link into a section of another skill file is plain text.

## 0.3.2

### Patch Changes

- 2d9b932: The README's Agent skill section runs `pnpm dlx skills@1.10.0 sync -a claude-code -y`, the current `skills sync`, in place of `skills@1.7.4 experimental_sync`.

## 0.3.1

### Patch Changes

- 2a02e71: The README and the agent skill show their examples in the Layers of a Consumer App's `src/` (ADR 0012): the error screen and the Drizzle Studio bridge live in `src/db/`, the `QueryClient` in `src/infra/query-client/index.ts`, and the full wipe in the settings module; the migration gate wraps the app's `QueryProvider`. The skill keeps the layout an app already has and never moves its files. No API changes.

## 0.3.0

### Minor Changes

- b2fa031: **Breaking:** the `react-native` peer is `>=0.88`: Expo SDK 58 is the oldest SDK the Package supports, and its tests run on SDK 58's React Native 0.88 and React 19.3. An app on Expo SDK 57 moves to SDK 58 with the Package:

  ```diff
  - "expo": "~57.0.24",
  - "react-native": "0.86.3",
  + "expo": "~58.0.25",
  + "react-native": "0.88.1",
  ```

### Patch Changes

- 41c0b0c: `MigrationGate` checks foreign keys only on a launch whose `migrate` applied a migration. It counts the rows of Drizzle's migrations table before and after the run, so a launch with nothing new skips the full scan and opens sooner, and a violation reaches `onError` once, on the launch that caused it, not at every launch after it. A launch that applies a migration reports a violation as before.

## 0.2.0

### Minor Changes

- 8d6e782: **Breaking:** `createQueryClientOptions()` took no argument and returned a literal, so it is now the
  constant `queryClientOptions`.

  ```diff
  - import { createQueryClientOptions } from "@byarcadia-app/database";
  - const queryClient = new QueryClient(createQueryClientOptions());
  + import { queryClientOptions } from "@byarcadia-app/database";
  + const queryClient = new QueryClient(queryClientOptions);
  ```

- 5e402ab: **Breaking:** `Seed` takes its flag as one `storage: { read, write }` pair, in place of `isSeeded` and `markSeeded`. The gate calls `write(true)` after the run. `SeedStorage` types the pair.

  ```diff
    export const seed: Seed<typeof schema> = {
  -   isSeeded: () => getStored("databaseSeeded"),
  -   markSeeded: () => setStored("databaseSeeded", true),
  +   storage: {
  +     read: () => getStored("databaseSeeded"),
  +     write: (isSeeded) => setStored("databaseSeeded", isSeeded),
  +   },
      run: (tx) => {},
    };
  ```

### Patch Changes

- 791fcae: The README and the skill name `no-restricted-imports` with `importNames` as the ban on drizzle's `useLiveQuery`, and `@byarcadia-app/anti-slop` 0.6.0 or later for the other two rules.

## 0.1.2

### Patch Changes

- 79459d4: The README and the skill say that `MigrationGate` reports a failed migration or a broken foreign key
  to `onError` before the error screen or the app's screens run their `useEffect`, and after the
  `useLayoutEffect` of a screen that mounts in the same React commit as the report. When `isSeeded()`
  reads `false` as the gate mounts, a broken foreign key is reported before the app's screens mount.
  Their Errors table gives the same order for a failed migration: `renderError` builds the error
  screen, and `onError` with `"migrate"` reports before that screen paints or runs its `useEffect`
  mount effects.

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
