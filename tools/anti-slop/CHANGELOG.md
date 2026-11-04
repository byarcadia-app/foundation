# @byarcadia-app/anti-slop

## 0.4.0

### Minor Changes

- e4a9a2a: `no-database-open-outside-client` reports `openDatabaseAsync` and `SQLiteProvider` as it reports
  `openDatabaseSync`, in any file but the one `owner` names. `SQLiteProvider` opens its database
  through `openDatabaseAsync`. In an app that turns the rule on, a file that imports either outside
  the owner fails lint. `deserializeDatabaseSync` and `deserializeDatabaseAsync` pass: they open an
  in-memory database.

  The message says what a second open does. expo-sqlite gives it the connection it already holds
  while the database path and options match. With other options or `useNewConnection`, it opens a
  second connection, without the owner's per-connection pragmas, foreign keys among them.

## 0.3.0

### Minor Changes

- cb88c81: A new rule, `no-database-open-outside-client`, keeps an app to one connection per database file. It
  reports expo-sqlite's `openDatabaseSync` in any file but the one that owns the connection. It sees
  an import by name, a namespace import, `require`, `import()` and a re-export. Its one option,
  `owner`, is that file's path from the app's root, `src/db/client.ts` by default, and the message
  names it:

  ```json
  { "anti-slop/no-database-open-outside-client": ["error", { "owner": "app/db.ts" }] }
  ```

## 0.2.0

### Minor Changes

- fea860c: **Breaking:** anti-slop runs on oxlint 1.89.0 exactly, the oxlint inside `vite-plus` 1.4.0. A
  Consumer App moves its `oxlint`, or its `vite-plus`, with the Tool, in one commit.

  ```diff
  - "oxlint": "1.88.0"
  + "oxlint": "1.89.0"
  ```

## 0.1.0

### Minor Changes

- e4e8c83: First release. The `anti-slop` oxlint JS plugin, for a Consumer App to install as a dev dependency
  in place of a vendored copy: 16 rules vendored from dmmulroy/anti-slop and 19 of Foundation's own,
  each off until the app's config turns it on as `anti-slop/<rule>`. It runs on oxlint 1.88.0 exactly,
  an optional peer that an app on Vite+ leaves out.
